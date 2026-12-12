"""Create a source-only distribution from reviewed project files."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "dist" / "NEXUS-source.zip"
PATTERNS = (
    "README.md", "DEVELOPMENT_PROGRESS.md", ".env.example", ".env.apple.example",
    ".gitignore", ".dockerignore", "package.json", ".github/workflows/*.yml",
    "docs/*.md", "web/*.js", "web/*.html", "web/*.css", "web/*.webmanifest",
    "web/*.png", "web/*.webp", "backend/*.py", "backend/Dockerfile",
    "backend/requirements.txt", "backend/content.json", "backend/migrations/*.sql",
    "ios/Nexus/*.swift", "ios/Nexus/*.plist", "ios/Nexus/*.entitlements",
    "ios/Nexus/*.xcprivacy", "ios/Nexus/Assets.xcassets/**/Contents.json",
    "ios/Nexus/Assets.xcassets/AppIcon.appiconset/Icon.png",
    "ios/NexusUITests/*.swift", "ios/NEXUS.xcodeproj/project.pbxproj",
    "ios/NEXUS.xcodeproj/xcshareddata/xcschemes/*.xcscheme",
    "tests/*.py", "tests/*.cjs", "tools/*.py"
)

def main():
    OUTPUT.parent.mkdir(exist_ok=True)
    files = sorted({p for pattern in PATTERNS for p in ROOT.glob(pattern) if p.is_file()})
    temporary = OUTPUT.with_suffix(".part")
    with ZipFile(temporary, "w", ZIP_DEFLATED) as archive:
        for file in files:
            archive.write(file, "NEXUS/" + file.relative_to(ROOT).as_posix())
    with ZipFile(temporary) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(files)
        assert "NEXUS/ios/NEXUS.xcodeproj/project.pbxproj" in archive.namelist()
    temporary.replace(OUTPUT)
    print(f"{OUTPUT.name}: {len(files)} files, {OUTPUT.stat().st_size:,} bytes")

if __name__ == "__main__":
    main()
