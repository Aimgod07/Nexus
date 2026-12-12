import AVFoundation
import MediaPlayer
import UIKit
import UniformTypeIdentifiers

final class StudyPlayer: NSObject, UIDocumentPickerDelegate, AVAudioPlayerDelegate {
    struct Track: Codable {
        let id: String
        let name: String
        let playlist: String
        let file: String
    }
    private let directory = FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("StudyAudio")
    private var tracks: [Track] = []
    private var player: AVAudioPlayer?
    private var current: Track?
    private var volume: Float = 1
    private var shuffle = false
    private var repeating = false
    private var playlist = "Deep focus"
    private var pendingImport: CheckedContinuation<Void,Error>?
    private var targets: [(MPRemoteCommand,Any)] = []

    override init() {
        super.init()
        if let data = try? Data(contentsOf:directory.appendingPathComponent("library.json")),
           let list = try? JSONDecoder().decode([Track].self,from:data) { tracks = list }
        let remote = MPRemoteCommandCenter.shared()
        bind(remote.playCommand) { [weak self] _ in self?.player?.play(); self?.updateInfo() }
        bind(remote.pauseCommand) { [weak self] _ in self?.player?.pause(); self?.updateInfo() }
        bind(remote.nextTrackCommand) { [weak self] _ in try? self?.skip(1) }
        bind(remote.previousTrackCommand) { [weak self] _ in try? self?.skip(-1) }
        bind(remote.changePlaybackPositionCommand) { [weak self] event in
            if let seek = event as? MPChangePlaybackPositionCommandEvent { self?.player?.currentTime = seek.positionTime; self?.updateInfo() }
        }
    }
    deinit { for (command,target) in targets { command.removeTarget(target) } }

    private func bind(_ command: MPRemoteCommand,_ action: @escaping (MPRemoteCommandEvent)->Void) {
        let target = command.addTarget { event in DispatchQueue.main.async { action(event) }; return .success }
        targets.append((command,target))
    }
    @MainActor func perform(_ d:[String:Any],host:UIViewController?) async throws -> [String:Any] {
        let command = d["command"] as? String ?? "status"
        playlist = d["playlist"] as? String ?? playlist
        shuffle = d["shuffle"] as? Bool ?? shuffle
        repeating = d["repeat"] as? Bool ?? repeating
        player?.numberOfLoops = repeating ? -1 : 0
        switch command {
        case "import":
            guard let host, pendingImport == nil else { throw AcademyError("Document picker is unavailable.") }
            try await withCheckedThrowingContinuation { (continuation:CheckedContinuation<Void,Error>) in
                pendingImport = continuation
                let picker = UIDocumentPickerViewController(forOpeningContentTypes:[.audio],asCopy:true)
                picker.allowsMultipleSelection = true
                picker.delegate = self
                host.present(picker,animated:true)
            }
        case "play":
            let id = d["id"] as? String ?? ""
            if let t = tracks.first(where:{$0.id == id}) { try play(t) }
        case "skip": try skip(d["direction"] as? Int ?? 1)
        case "seek": player?.currentTime = max(0,min(d["seconds"] as? Double ?? 0,player?.duration ?? 0))
        case "volume": volume = max(0,min(1,d["volume"] as? Float ?? 1)); player?.volume = volume
        case "clear":
            player?.stop()
            player = nil
            current = nil
            tracks = []
            if FileManager.default.fileExists(atPath:directory.path) { try FileManager.default.removeItem(at:directory) }
        case "status": break
        default: throw AcademyError("Unknown audio command.")
        }
        updateInfo()
        return ["tracks":tracks.map { ["id":$0.id,"name":$0.name,"playlist":$0.playlist] },
                "current":current?.id ?? "", "playing":player?.isPlaying ?? false,
                "time":player?.currentTime ?? 0, "duration":player?.duration ?? 0, "volume":volume]
    }

    private func play(_ track:Track) throws {
        if current?.id == track.id, let player {
            if player.isPlaying { player.pause() } else { player.play() }
        } else {
            let next = try AVAudioPlayer(contentsOf:directory.appendingPathComponent(track.file))
            try AVAudioSession.sharedInstance().setCategory(.playback,mode:.default)
            try AVAudioSession.sharedInstance().setActive(true)
            next.volume = volume
            next.numberOfLoops = repeating ? -1 : 0
            next.delegate = self
            guard next.play() else { throw AcademyError("Audio playback failed.") }
            player = next
            current = track
        }
        updateInfo()
    }
    private func skip(_ direction:Int) throws {
        let list = tracks.filter { $0.playlist == playlist }
        guard !list.isEmpty else { return }
        let index = list.firstIndex(where:{$0.id == current?.id}) ?? -1
        let jump = shuffle && list.count > 1 ? Int.random(in:1..<list.count) : direction
        let track = list[(index+jump+2*list.count)%list.count]
        current = nil
        try play(track)
    }
    private func updateInfo() {
        guard let current, let player else { MPNowPlayingInfoCenter.default().nowPlayingInfo = nil; return }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [MPMediaItemPropertyTitle:current.name,
            MPMediaItemPropertyAlbumTitle:current.playlist,MPMediaItemPropertyPlaybackDuration:player.duration,
            MPNowPlayingInfoPropertyElapsedPlaybackTime:player.currentTime,MPNowPlayingInfoPropertyPlaybackRate:player.isPlaying ? 1.0 : 0.0]
    }
    func audioPlayerDidFinishPlaying(_ player:AVAudioPlayer,successfully flag:Bool) { if flag { try? skip(1) } }
    func documentPickerWasCancelled(_ controller:UIDocumentPickerViewController) {
        pendingImport?.resume()
        pendingImport = nil
    }
    func documentPicker(_ controller:UIDocumentPickerViewController,didPickDocumentsAt urls:[URL]) {
        var copied:[URL] = []
        defer { pendingImport = nil }
        do {
            try FileManager.default.createDirectory(at:directory,withIntermediateDirectories:true)
            var updated = tracks
            for url in urls {
                let access = url.startAccessingSecurityScopedResource()
                defer { if access { url.stopAccessingSecurityScopedResource() } }
                let id = UUID().uuidString
                let file = id + "." + url.pathExtension
                let dest = directory.appendingPathComponent(file)
                try FileManager.default.copyItem(at:url,to:dest)
                copied.append(dest)
                updated.append(Track(id:id,name:url.lastPathComponent,playlist:playlist,file:file))
            }
            try JSONEncoder().encode(updated).write(to:directory.appendingPathComponent("library.json"),options:.atomic)
            tracks = updated
            pendingImport?.resume()
        } catch {
            for url in copied { try? FileManager.default.removeItem(at:url) }
            pendingImport?.resume(throwing:error)
        }
    }
}

