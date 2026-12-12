import XCTest

final class AcademyUITests: XCTestCase {
    func testBundledWorkspaceAndLessonReader() throws {
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout:15))
        let start = web.buttons["Start learning"]
        let next = web.buttons["Continue learning"]
        if start.waitForExistence(timeout:8) {
            start.tap()
        } else {
            XCTAssertTrue(next.waitForExistence(timeout:5))
            next.tap()
        }
        XCTAssertTrue(web.buttons["Take a note"].waitForExistence(timeout:8))
        XCTAssertTrue(web.staticTexts["Knowledge check"].exists || web.descendants(matching:.any)["Knowledge check"].exists)
    }
}
