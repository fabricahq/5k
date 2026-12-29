// Draws the app icon, the same mountains as web/icon.svg: `swift icon.swift DIR.iconset`.
import AppKit

let folder = CommandLine.arguments[1]
try FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
for points in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let side = points * scale, s = CGFloat(side)
        let image = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: side, pixelsHigh: side, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: image)
        NSGradient(starting: NSColor(red: 0.15, green: 0.55, blue: 0.36, alpha: 1), ending: NSColor(red: 0.09, green: 0.40, blue: 0.25, alpha: 1))!
            .draw(in: NSBezierPath(roundedRect: NSRect(x: s * 0.1, y: s * 0.1, width: s * 0.8, height: s * 0.8), xRadius: s * 0.18, yRadius: s * 0.18), angle: -90)
        // The drawing is 32 by 32 with its top left at 0, on a plate that fills the middle 80%.
        func at(_ x: CGFloat, _ y: CGFloat) -> NSPoint { NSPoint(x: s * (0.1 + 0.8 * x / 32), y: s * (0.9 - 0.8 * y / 32)) }
        let peaks = NSBezierPath()
        peaks.move(to: at(5.5, 23.5))
        for (x, y) in [(13, 11), (17.2, 17.7), (19.8, 13.8), (26.5, 23.5)] as [(CGFloat, CGFloat)] { peaks.line(to: at(x, y)) }
        peaks.close()
        NSColor.white.setFill()
        peaks.fill()
        let line = NSBezierPath()
        line.move(to: at(8.5, 7.5))
        line.line(to: at(23.5, 7.5))
        line.lineWidth = s * 0.05
        line.lineCapStyle = .round
        NSColor.white.withAlphaComponent(0.55).setStroke()
        line.stroke()
        try image.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(folder)/icon_\(points)x\(points)\(scale == 2 ? "@2x" : "").png"))
    }
}
