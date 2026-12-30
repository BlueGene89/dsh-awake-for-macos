import AppKit
import Foundation

struct MenuTask: Codable {
    let id: String
    let title: String?
    let kind: String?
    let updatedAt: Double?
}

struct MenuState: Codable {
    let mode: String
    let allowDisplaySleep: Bool
    let attentionAnimation: Bool
    let running: [MenuTask]
    let recent: [MenuTask]
    let unread: [MenuTask]
    let activeCount: Int
    let attentionCount: Int
    let unreadCount: Int
}

struct MenuIconStyle: Equatable {
    let isDark: Bool
    let highContrast: Bool

    var key: String {
        "\(isDark ? "dark" : "light")-\(highContrast ? "contrast" : "normal")"
    }
}

/// Draws the colored whale and its static state badge. The badge makes
/// running, completed-unread and attention distinct even when motion is off.
enum MenuIconRenderer {
    private struct RGB {
        let r: Double
        let g: Double
        let b: Double

        var cgColor: CGColor {
            CGColor(srgbRed: r, green: g, blue: b, alpha: 1)
        }
    }

    private static let canvas: CGFloat = 64
    private static let badgeCenter = CGPoint(x: 47, y: 15.5)
    private static let badgeRadius: CGFloat = 10.5
    private static let cutoutRadius: CGFloat = 13.5

    private static func whaleColor(for state: String, style: MenuIconStyle) -> RGB {
        if state == "attention" {
            if style.isDark {
                return style.highContrast
                    ? RGB(r: 1.00, g: 0.851, b: 0.541)
                    : RGB(r: 0.980, g: 0.804, b: 0.408)
            }
            return style.highContrast
                ? RGB(r: 0.541, g: 0.239, b: 0.020)
                : RGB(r: 0.706, g: 0.325, b: 0.035)
        }
        if style.isDark {
            return style.highContrast
                ? RGB(r: 0.663, g: 0.722, b: 1.00)
                : RGB(r: 0.486, g: 0.580, b: 1.00)
        }
        return style.highContrast
            ? RGB(r: 0.184, g: 0.286, b: 0.820)
            : RGB(r: 0.302, g: 0.420, b: 0.996)
    }

    private static func glyphColor(style: MenuIconStyle) -> RGB {
        style.isDark
            ? RGB(r: 0.063, g: 0.082, b: 0.122)
            : RGB(r: 1.0, g: 1.0, b: 1.0)
    }

    private static func badgeRect(radius: CGFloat) -> CGRect {
        CGRect(
            x: badgeCenter.x - radius,
            y: badgeCenter.y - radius,
            width: radius * 2,
            height: radius * 2
        )
    }

    private static func stroke(_ ctx: CGContext, color: RGB, width: CGFloat, path: CGPath) {
        ctx.addPath(path)
        ctx.setStrokeColor(color.cgColor)
        ctx.setLineWidth(width)
        ctx.setLineCap(.round)
        ctx.setLineJoin(.round)
        ctx.strokePath()
    }

    private static func drawRunningGlyph(_ ctx: CGContext, color: RGB) {
        let path = CGMutablePath()
        path.addArc(
            center: badgeCenter,
            radius: 4.7,
            startAngle: 0.65,
            endAngle: 5.55,
            clockwise: false
        )
        stroke(ctx, color: color, width: 3.3, path: path)
    }

    private static func drawUnreadGlyph(_ ctx: CGContext, color: RGB) {
        let path = CGMutablePath()
        path.move(to: CGPoint(x: 42.4, y: 15.7))
        path.addLine(to: CGPoint(x: 45.9, y: 12.0))
        path.addLine(to: CGPoint(x: 52.0, y: 19.4))
        stroke(ctx, color: color, width: 3.4, path: path)
    }

    private static func drawAttentionGlyph(_ ctx: CGContext, color: RGB) {
        let path = CGMutablePath()
        path.move(to: CGPoint(x: badgeCenter.x, y: 14.3))
        path.addLine(to: CGPoint(x: badgeCenter.x, y: 20.5))
        stroke(ctx, color: color, width: 3.6, path: path)
        ctx.setFillColor(color.cgColor)
        ctx.fillEllipse(in: CGRect(x: badgeCenter.x - 1.9, y: 9.3, width: 3.8, height: 3.8))
    }

    static func baseImage(state: String, style: MenuIconStyle, maskImage: CGImage) -> NSImage? {
        guard state == "attention" || state == "running" || state == "unread" else { return nil }
        guard let ctx = CGContext(
            data: nil,
            width: Int(canvas),
            height: Int(canvas),
            bitsPerComponent: 8,
            bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { return nil }
        ctx.interpolationQuality = .high
        ctx.setShouldAntialias(true)
        let rect = CGRect(x: 0, y: 0, width: canvas, height: canvas)

        // Use the whale's alpha as a mask, then replace it with the state color.
        ctx.draw(maskImage, in: rect)
        let stateColor = whaleColor(for: state, style: style)
        ctx.setBlendMode(.sourceIn)
        ctx.setFillColor(stateColor.cgColor)
        ctx.fill(rect)
        ctx.setBlendMode(.normal)

        // Leave a clean gap around the badge so it separates from the whale.
        ctx.setBlendMode(.clear)
        ctx.fillEllipse(in: badgeRect(radius: cutoutRadius))
        ctx.setBlendMode(.normal)
        ctx.setFillColor(stateColor.cgColor)
        ctx.fillEllipse(in: badgeRect(radius: badgeRadius))

        let glyph = glyphColor(style: style)
        switch state {
        case "running":
            drawRunningGlyph(ctx, color: glyph)
        case "unread":
            drawUnreadGlyph(ctx, color: glyph)
        case "attention":
            drawAttentionGlyph(ctx, color: glyph)
        default:
            break
        }

        guard let cgImage = ctx.makeImage() else { return nil }
        let image = NSImage(cgImage: cgImage, size: NSSize(width: 18, height: 18))
        image.isTemplate = false
        return image
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var statusItem: NSStatusItem!
    private var state: MenuState?
    private var timer: Timer?
    private var failures = 0
    private var busy = false
    private var currentBaseKey = "idle"
    private var sweepBaseKey = ""
    private var sweepTimer: Timer?
    private var transitionTimer: Timer?
    private var lastShownImage: NSImage?
    private var normalImage: NSImage?
    private var goldImage: NSImage?
    private var blueImage: NSImage?
    private var whiteImage: NSImage?
    private var darkImage: NSImage?
    private var whaleMaskImage: CGImage?
    private var iconCache: [String: NSImage] = [:]
    private var currentStyleKey = ""

    private var port: Int = 0
    private var token: String = ""
    private var iconPath: String = ""
    private var goldPath: String = ""
    private var bluePath: String = ""
    private var whitePath: String = ""
    private var darkPath: String = ""
    private var appPath: String = ""
    private var zh: Bool = Locale.preferredLanguages.first?.hasPrefix("zh") == true

    func configure() {
        let args = CommandLine.arguments
        var i = 1
        while i + 1 < args.count {
            switch args[i] {
            case "--port": port = Int(args[i + 1]) ?? 0
            case "--icon": iconPath = args[i + 1]
            case "--gold": goldPath = args[i + 1]
            case "--blue": bluePath = args[i + 1]
            case "--white": whitePath = args[i + 1]
            case "--dark": darkPath = args[i + 1]
            case "--app": appPath = args[i + 1]
            case "--lang": zh = args[i + 1] == "zh"
            default: break
            }
            i += 2
        }
        if token.isEmpty, let line = readLine() {
            token = line.trimmingCharacters(in: .whitespacesAndNewlines)
        }
        if token.isEmpty { exit(1) }
    }

    deinit {
        NSWorkspace.shared.notificationCenter.removeObserver(self)
        NotificationCenter.default.removeObserver(self)
        DistributedNotificationCenter.default().removeObserver(self)
    }

    private func text(_ key: String) -> String {
        let table: [String: (String, String)] = [
            "running": ("正在运行", "Running"),
            "recent": ("最近任务", "Recent tasks"),
            "unread": ("待查看", "Waiting to view"),
            "task": ("任务", "Task"),
            "job": ("后台任务", "Background job"),
            "untitled": ("未命名任务", "Untitled task"),
            "newChat": ("新对话", "New conversation"),
            "open": ("打开 DeepSeek Harness", "Open DeepSeek Harness"),
            "refresh": ("刷新页面", "Reload page"),
            "awake": ("保持唤醒", "Stay awake"),
            "off": ("关", "Off"),
            "always": ("一直常开", "Always on"),
            "taskMode": ("仅任务", "Only while tasks run"),
            "restart": ("重启应用…", "Restart app…"),
            "quit": ("退出 DeepSeek Harness…", "Quit DeepSeek Harness…"),
            "cancel": ("取消", "Cancel"),
            "ok": ("好", "OK"),
            "actionFailed": ("操作失败", "Action failed"),
            "restartConfirmTitle": ("重启 DeepSeek Harness？", "Restart DeepSeek Harness?"),
            "restartConfirmText": ("有任务正在运行，重启会中断它们。", "Tasks are running and will be interrupted by the restart."),
            "quitConfirmTitle": ("退出 DeepSeek Harness？", "Quit DeepSeek Harness?"),
            "quitConfirmText": ("有任务正在运行，退出会中断它们。", "Tasks are running and will be interrupted if you quit."),
            "connecting": ("正在连接 DeepSeek Harness…", "Connecting to DeepSeek Harness…"),
            "statusRunning": ("有任务正在运行", "Tasks are running"),
            "statusIdle": ("当前没有运行中的任务", "No running tasks"),
            "attentionTip": ("需要你确认", "Needs your confirmation"),
            "completedTip": ("已完成待查看", "Completed, waiting to be viewed"),
        ]
        let pair = table[key] ?? (key, key)
        return zh ? pair.0 : pair.1
    }

    private func truncate(_ value: String, limit: Int = 38) -> String {
        let clean = value.replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespacesAndNewlines)
        return clean.count > limit ? String(clean.prefix(limit - 1)) + "…" : clean
    }

    private func displayTitle(_ task: MenuTask) -> String {
        let raw = (task.title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        return raw.isEmpty ? text("untitled") : truncate(raw)
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        configure()
        if let buttonImage = NSImage(contentsOfFile: iconPath) {
            buttonImage.size = NSSize(width: 18, height: 18)
            buttonImage.isTemplate = true
            normalImage = buttonImage
            whaleMaskImage = buttonImage.cgImage(forProposedRect: nil, context: nil, hints: nil)
            statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
            statusItem.button?.image = buttonImage
        } else {
            statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
            statusItem.button?.title = "DSH"
        }
        if let loadedGold = NSImage(contentsOfFile: goldPath) {
            loadedGold.size = NSSize(width: 18, height: 18)
            loadedGold.isTemplate = false
            goldImage = loadedGold
        }
        if let loadedBlue = NSImage(contentsOfFile: bluePath) {
            loadedBlue.size = NSSize(width: 18, height: 18)
            loadedBlue.isTemplate = false
            blueImage = loadedBlue
        }
        if let loadedWhite = NSImage(contentsOfFile: whitePath) {
            loadedWhite.size = NSSize(width: 18, height: 18)
            loadedWhite.isTemplate = false
            whiteImage = loadedWhite
        }
        if let loadedDark = NSImage(contentsOfFile: darkPath) {
            loadedDark.size = NSSize(width: 18, height: 18)
            loadedDark.isTemplate = false
            darkImage = loadedDark
        }
        lastShownImage = idleBitmap()
        statusItem.button?.toolTip = "DeepSeek Harness"
        statusItem.button?.setAccessibilityLabel("DeepSeek Harness")
        statusItem.button?.target = self
        statusItem.button?.action = #selector(statusItemClicked(_:))
        statusItem.button?.sendAction(on: [.leftMouseUp, .rightMouseUp])

        fetchState()
        timer = Timer.scheduledTimer(withTimeInterval: 2.0, repeats: true) { [weak self] _ in
            self?.fetchState()
        }
        if let timer = timer {
            RunLoop.main.add(timer, forMode: .common)
        }
        NSWorkspace.shared.notificationCenter.addObserver(
            self,
            selector: #selector(accessibilityOptionsChanged),
            name: NSWorkspace.accessibilityDisplayOptionsDidChangeNotification,
            object: nil
        )
        DistributedNotificationCenter.default().addObserver(
            self,
            selector: #selector(appearanceChanged),
            name: Notification.Name("AppleInterfaceThemeChangedNotification"),
            object: nil
        )
    }

    private func iconStyle() -> MenuIconStyle {
        let isDark = statusItem?.button?.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua
        return MenuIconStyle(
            isDark: isDark,
            highContrast: NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast
        )
    }

    @objc private func appearanceChanged() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let state = self.state else { return }
            self.applyIconState(state)
        }
    }

    @objc private func accessibilityOptionsChanged() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let state = self.state else { return }
            self.applyIconState(state)
        }
    }

    private func request(path: String) -> URLRequest? {
        guard port > 0, !token.isEmpty, let url = URL(string: "http://127.0.0.1:\(port)\(path)") else { return nil }
        var request = URLRequest(url: url)
        request.timeoutInterval = 4.5
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        return request
    }

    private func fetchState() {
        guard !busy, let request = request(path: "/state") else { return }
        busy = true
        URLSession.shared.dataTask(with: request) { [weak self] data, response, error in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.busy = false
                if let data = data, let decoded = try? JSONDecoder().decode(MenuState.self, from: data) {
                    self.state = decoded
                    self.failures = 0
                    var tip = "DeepSeek Harness — " + (decoded.activeCount > 0 ? self.text("statusRunning") : self.text("statusIdle"))
                    if decoded.attentionCount > 0 {
                        tip += " · \(decoded.attentionCount) \(self.text("attentionTip"))"
                    }
                    if decoded.unreadCount > 0 {
                        tip += " · \(decoded.unreadCount) \(self.text("completedTip"))"
                    }
                    self.statusItem.button?.toolTip = tip
                    self.applyIconState(decoded)
                } else {
                    self.failures += 1
                    if self.failures >= 8 {
                        NSApp.terminate(nil)
                    }
                }
            }
        }.resume()
    }

    private func idleBitmap() -> NSImage? {
        return iconStyle().isDark ? whiteImage : darkImage
    }

    private func setShown(_ image: NSImage?) {
        statusItem.button?.image = image
        lastShownImage = image
    }

    private func stopSweep() {
        sweepTimer?.invalidate()
        sweepTimer = nil
        sweepBaseKey = ""
    }

    private func stopTransition() {
        transitionTimer?.invalidate()
        transitionTimer = nil
    }

    private func stopAnimations() {
        stopSweep()
        stopTransition()
    }

    private func baseImage(for key: String, style: MenuIconStyle? = nil) -> NSImage? {
        if key != "attention" && key != "running" && key != "unread" {
            return normalImage
        }
        let style = style ?? iconStyle()
        let cacheKey = "\(key)|\(style.key)"
        if let cached = iconCache[cacheKey] { return cached }
        var image: NSImage?
        if let mask = whaleMaskImage {
            image = MenuIconRenderer.baseImage(state: key, style: style, maskImage: mask)
        }
        if image == nil {
            image = key == "attention" ? (goldImage ?? normalImage) : (blueImage ?? normalImage)
        }
        if let image = image {
            iconCache[cacheKey] = image
        }
        return image
    }

    private func applyIconState(_ state: MenuState) {
        let style = iconStyle()
        let styleChanged = style.key != currentStyleKey
        currentStyleKey = style.key
        let attention = state.attentionCount > 0
        let running = state.activeCount > 0
        let unread = state.unreadCount > 0
        let reduceMotion = NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        let motionAllowed = state.attentionAnimation && !reduceMotion
        let targetKey = attention ? "attention" : (running ? "running" : (unread ? "unread" : "idle"))
        let targetImage = baseImage(for: targetKey, style: style)

        // Appearance, contrast or menu-bar polarity changes need a new bitmap
        // and a fresh sheen, but no cross-state animation.
        if styleChanged {
            stopAnimations()
            currentBaseKey = targetKey
            completeBase(key: targetKey, motionAllowed: motionAllowed)
            return
        }

        if targetKey != currentBaseKey {
            let previousKey = currentBaseKey
            stopAnimations()
            currentBaseKey = targetKey

            // Running and completed-unread share the same DeepSeek blue.
            // When work starts again from the static blue completion state,
            // resume the sheen immediately without a redundant blue-to-blue fade.
            if previousKey == "unread" && targetKey == "running", let target = targetImage {
                setShown(target)
                if motionAllowed { startSweepLoop(baseImage: target, key: targetKey) }
                return
            }

            let from: NSImage?
            if previousKey == "idle" {
                from = idleBitmap() ?? lastShownImage
            } else if targetKey == "unread" && previousKey == "running" {
                // Let the current sheen frame fade out naturally into static blue.
                from = lastShownImage ?? baseImage(for: previousKey)
            } else {
                from = baseImage(for: previousKey) ?? lastShownImage
            }

            if motionAllowed, let from = from {
                if targetKey == "idle", let idle = idleBitmap() {
                    startBaseTransition(from: from, to: idle, toKey: "idle", motionAllowed: motionAllowed)
                    return
                }
                if let target = targetImage {
                    startBaseTransition(from: from, to: target, toKey: targetKey, motionAllowed: motionAllowed)
                    return
                }
            }
            completeBase(key: targetKey, motionAllowed: motionAllowed)
            return
        }

        switch targetKey {
        case "idle":
            stopAnimations()
            setShown(normalImage)
            lastShownImage = idleBitmap()
        case "unread":
            // A finished task that still needs to be viewed stays solid blue: no sweep.
            stopAnimations()
            setShown(targetImage)
        default:
            if motionAllowed {
                if sweepTimer == nil && transitionTimer == nil, let target = targetImage {
                    startSweepLoop(baseImage: target, key: targetKey)
                }
            } else {
                stopAnimations()
                setShown(targetImage)
            }
        }
    }

    private func normalizedPixels(_ image: NSImage) -> [UInt8]? {
        guard let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else { return nil }
        let size = 64
        var buffer = [UInt8](repeating: 0, count: size * size * 4)
        let drawn = buffer.withUnsafeMutableBytes { raw -> Bool in
            let space = CGColorSpaceCreateDeviceRGB()
            guard let ctx = CGContext(data: raw.baseAddress, width: size, height: size, bitsPerComponent: 8, bytesPerRow: size * 4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
            let rect = CGRect(x: 0, y: 0, width: size, height: size)
            ctx.clear(rect)
            ctx.draw(cg, in: rect)
            return true
        }
        return drawn ? buffer : nil
    }

    private func makeBlendFrames(from: NSImage, to: NSImage, count: Int) -> [NSImage] {
        guard let first = normalizedPixels(from), let second = normalizedPixels(to) else { return [] }
        let size = 64
        let pixelCount = size * size
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        var frames: [NSImage] = []
        for step in 0...count {
            let raw = Double(step) / Double(count)
            let eased = raw * raw * (3 - 2 * raw)
            var output = [UInt8](repeating: 0, count: pixelCount * 4)
            for i in 0..<pixelCount {
                let a0 = Double(first[i * 4 + 3]) / 255.0
                let a1 = Double(second[i * 4 + 3]) / 255.0
                let w0 = a0 * (1 - eased)
                let w1 = a1 * eased
                let alpha = w0 + w1
                if alpha <= 0.0001 { continue }
                for channel in 0..<3 {
                    // Weight colors by their own alpha, blend in linear light, then premultiply.
                    let c0 = pow(min(1, max(0, (Double(first[i * 4 + channel]) / 255.0) / max(a0, 0.0001))), 2.2)
                    let c1 = pow(min(1, max(0, (Double(second[i * 4 + channel]) / 255.0) / max(a1, 0.0001))), 2.2)
                    let mixed = (c0 * w0 + c1 * w1) / alpha
                    let encoded = pow(min(1, max(0, mixed)), 1 / 2.2) * alpha
                    output[i * 4 + channel] = UInt8(min(255, max(0, (encoded * 255.0).rounded())))
                }
                output[i * 4 + 3] = UInt8(min(255, max(0, (alpha * 255.0).rounded())))
            }
            let data = Data(output)
            guard let provider = CGDataProvider(data: data as CFData), let cg = CGImage(
                width: size, height: size, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: size * 4,
                space: colorSpace, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
                provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent
            ) else { continue }
            let image = NSImage(cgImage: cg, size: NSSize(width: 18, height: 18))
            image.isTemplate = false
            frames.append(image)
        }
        return frames
    }

    private func startBaseTransition(from: NSImage, to: NSImage, toKey: String, motionAllowed: Bool) {
        let frames = makeBlendFrames(from: from, to: to, count: 30)
        guard !frames.isEmpty else {
            finishBaseTransition(toKey: toKey, motionAllowed: motionAllowed)
            return
        }
        let interval = 1.0 / Double(frames.count - 1)
        var index = 0
        setShown(frames[0])
        let timer = Timer(timeInterval: interval, repeats: true) { [weak self] timer in
            guard let self = self, self.currentBaseKey == toKey else { timer.invalidate(); return }
            index += 1
            if index >= frames.count {
                timer.invalidate()
                self.transitionTimer = nil
                self.finishBaseTransition(toKey: toKey, motionAllowed: motionAllowed)
                return
            }
            self.setShown(frames[index])
        }
        transitionTimer = timer
        RunLoop.main.add(timer, forMode: .common)
    }

    private func completeBase(key: String, motionAllowed: Bool) {
        if key == "idle" {
            setShown(normalImage)
            lastShownImage = idleBitmap()
            return
        }
        let target = baseImage(for: key)
        setShown(target)
        guard key == "attention" || key == "running" else {
            // Unread completion is a deliberate static blue state.
            return
        }
        if motionAllowed, let target = target {
            startSweepLoop(baseImage: target, key: key)
        }
    }

    private func finishBaseTransition(toKey: String, motionAllowed: Bool) {
        guard currentBaseKey == toKey else { return }
        completeBase(key: toKey, motionAllowed: motionAllowed)
    }

    private func makeSweepFrames(base: NSImage, key: String) -> [NSImage] {
        guard let pixels = normalizedPixels(base) else { return [] }
        let size = 64
        let pixelCount = size * size
        let stepCount = 40
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        // Soft tinted sheen: cooler white-blue on the blue whale, warm pale gold on the gold whale.
        let sheen: (Double, Double, Double) = key == "running" ? (0.78, 0.89, 1.0) : (1.0, 0.97, 0.83)
        let sheenLinear: [Double] = [pow(sheen.0, 2.2), pow(sheen.1, 2.2), pow(sheen.2, 2.2)]
        var frames: [NSImage] = []
        for step in 0...stepCount {
            // Travel fully outside the glyph on both ends so the sheen never pops in or out.
            let progress = Double(step) / Double(stepCount)
            let center = -50.0 + progress * 187.0
            let sigma = 12.5
            let diagonal = 0.38
            var output = [UInt8](repeating: 0, count: pixelCount * 4)
            for y in 0..<size {
                for x in 0..<size {
                    let i = y * size + x
                    let alpha = Double(pixels[i * 4 + 3]) / 255.0
                    if alpha <= 0.0001 { continue }
                    let along = Double(x) + Double(size - 1 - y) * diagonal
                    let delta = along - center
                    let gaussian = exp(-(delta * delta) / (2 * sigma * sigma))
                    let amount = gaussian * 0.58
                    for channel in 0..<3 {
                        let baseEncoded = min(1, max(0, (Double(pixels[i * 4 + channel]) / 255.0) / max(alpha, 0.0001)))
                        let baseLinear = pow(baseEncoded, 2.2)
                        let mixed = baseLinear * (1 - amount) + sheenLinear[channel] * amount
                        let encoded = pow(min(1, max(0, mixed)), 1 / 2.2) * alpha
                        output[i * 4 + channel] = UInt8(min(255, max(0, (encoded * 255.0).rounded())))
                    }
                    output[i * 4 + 3] = UInt8(min(255, max(0, (alpha * 255.0).rounded())))
                }
            }
            let data = Data(output)
            guard let provider = CGDataProvider(data: data as CFData), let cg = CGImage(
                width: size, height: size, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: size * 4,
                space: colorSpace, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
                provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent
            ) else { continue }
            let frame = NSImage(cgImage: cg, size: NSSize(width: 18, height: 18))
            frame.isTemplate = false
            frames.append(frame)
        }
        return frames
    }

    private func startSweepLoop(baseImage: NSImage?, key: String) {
        guard let baseImage = baseImage else { return }
        let frames = makeSweepFrames(base: baseImage, key: key)
        guard !frames.isEmpty else {
            setShown(baseImage)
            return
        }
        sweepBaseKey = key
        let interval = 1.35 / Double(frames.count)
        let pauseTicks = max(1, Int(1.15 / interval))
        var index = 0
        var rest = 0
        setShown(frames[0])
        let timer = Timer(timeInterval: interval, repeats: true) { [weak self] timer in
            guard let self = self else { timer.invalidate(); return }
            guard self.sweepBaseKey == key else {
                timer.invalidate()
                return
            }
            if rest > 0 {
                rest -= 1
                if rest == 0 {
                    index = 0
                    self.setShown(frames[0])
                }
                return
            }
            index += 1
            if index >= frames.count {
                self.setShown(baseImage)
                rest = pauseTicks
                index = frames.count
                return
            }
            self.setShown(frames[index])
        }
        sweepTimer = timer
        RunLoop.main.add(timer, forMode: .common)
    }

    private func send(_ payload: [String: Any], completion: ((Int, String?) -> Void)? = nil) {
        guard let requestBase = request(path: "/action"), let body = try? JSONSerialization.data(withJSONObject: payload) else {
            completion?(-1, "Invalid request")
            return
        }
        var request = requestBase
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = body
        URLSession.shared.dataTask(with: request) { data, response, error in
            DispatchQueue.main.async {
                let status = (response as? HTTPURLResponse)?.statusCode ?? -1
                var message: String?
                if let data = data, let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                    message = object["error"] as? String
                }
                if status >= 200 && status < 300 {
                    completion?(status, nil)
                } else {
                    completion?(status, message ?? error?.localizedDescription ?? "HTTP \(status)")
                }
            }
        }.resume()
    }

    private func showError(_ message: String) {
        let alert = NSAlert()
        alert.messageText = text("actionFailed")
        alert.informativeText = message
        alert.alertStyle = .warning
        alert.addButton(withTitle: text("ok"))
        NSApp.activate(ignoringOtherApps: true)
        alert.runModal()
    }

    private func sendSimple(_ payload: [String: Any]) {
        send(payload) { [weak self] status, message in
            if status < 200 || status >= 300 {
                self?.showError(message ?? "HTTP \(status)")
            } else {
                self?.fetchState()
            }
        }
    }

    private func activateDSH() {
        if let app = NSRunningApplication.runningApplications(withBundleIdentifier: "com.deepseek.dsh").first {
            app.activate(options: [.activateAllWindows])
            return
        }
        if !appPath.isEmpty {
            let url = URL(fileURLWithPath: appPath)
            NSWorkspace.shared.openApplication(at: url, configuration: NSWorkspace.OpenConfiguration()) { _, _ in }
        }
    }

    @objc private func statusItemClicked(_ sender: NSStatusBarButton) {
        fetchState()
        guard let menu = makeMenu() else { return }
        menu.popUp(positioning: nil, at: NSPoint(x: 0, y: sender.bounds.height + 5), in: sender)
    }

    private func addHeader(_ title: String, to menu: NSMenu) {
        let item = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        item.isEnabled = false
        menu.addItem(item)
    }

    private func addTask(_ task: MenuTask, to menu: NSMenu) {
        let item = NSMenuItem(title: displayTitle(task), action: task.id.isEmpty ? nil : #selector(openTask(_:)), keyEquivalent: "")
        item.target = self
        item.representedObject = task.id
        item.isEnabled = !task.id.isEmpty
        item.toolTip = task.kind == "job" ? text("job") : text("task")
        menu.addItem(item)
    }

    private func makeMenu() -> NSMenu? {
        let menu = NSMenu()
        menu.autoenablesItems = false
        guard let state = state else {
            let item = NSMenuItem(title: text("connecting"), action: nil, keyEquivalent: "")
            item.isEnabled = false
            menu.addItem(item)
            return menu
        }
        if !state.running.isEmpty {
            addHeader(text("running"), to: menu)
            for task in state.running.prefix(5) { addTask(task, to: menu) }
        }
        if !state.recent.isEmpty {
            if menu.numberOfItems > 0 { menu.addItem(.separator()) }
            addHeader(text("recent"), to: menu)
            for task in state.recent.prefix(5) { addTask(task, to: menu) }
        }
        if !state.unread.isEmpty {
            if menu.numberOfItems > 0 { menu.addItem(.separator()) }
            addHeader(text("unread"), to: menu)
            for task in state.unread.prefix(8) { addTask(task, to: menu) }
        }
        if menu.numberOfItems > 0 { menu.addItem(.separator()) }

        let newItem = NSMenuItem(title: text("newChat"), action: #selector(newChat), keyEquivalent: "")
        newItem.target = self
        menu.addItem(newItem)

        let openItem = NSMenuItem(title: text("open"), action: #selector(openApp), keyEquivalent: "")
        openItem.target = self
        menu.addItem(openItem)

        let refreshItem = NSMenuItem(title: text("refresh"), action: #selector(reloadPage), keyEquivalent: "")
        refreshItem.target = self
        menu.addItem(refreshItem)

        let awakeItem = NSMenuItem(title: text("awake"), action: nil, keyEquivalent: "")
        let awakeMenu = NSMenu()
        awakeMenu.autoenablesItems = false
        let modes: [(String, String)] = [("off", "off"), ("always", "always"), ("task", "taskMode")]
        for (value, key) in modes {
            let item = NSMenuItem(title: text(key), action: #selector(setMode(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = value
            item.state = state.mode == value ? .on : .off
            awakeMenu.addItem(item)
        }
        awakeItem.submenu = awakeMenu
        menu.addItem(awakeItem)

        menu.addItem(.separator())

        let restartItem = NSMenuItem(title: text("restart"), action: #selector(restartApp), keyEquivalent: "")
        restartItem.target = self
        menu.addItem(restartItem)

        let quitItem = NSMenuItem(title: text("quit"), action: #selector(quitApp), keyEquivalent: "")
        quitItem.target = self
        menu.addItem(quitItem)

        return menu
    }

    private func confirm(title: String, informative: String, confirmLabel: String) -> Bool {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = informative
        alert.alertStyle = .warning
        alert.addButton(withTitle: confirmLabel)
        alert.addButton(withTitle: text("cancel"))
        NSApp.activate(ignoringOtherApps: true)
        return alert.runModal() == .alertFirstButtonReturn
    }

    private func confirmActiveAction(_ action: String) -> Bool {
        let isRestart = action == "restart"
        let title = isRestart ? text("restartConfirmTitle") : text("quitConfirmTitle")
        let informative = isRestart ? text("restartConfirmText") : text("quitConfirmText")
        let label = isRestart ? text("restart") : text("quit")
        guard confirm(title: title, informative: informative, confirmLabel: label) else { return false }
        send(["action": action, "confirmed": true]) { [weak self] status, message in
            if status < 200 || status >= 300 {
                self?.showError(message ?? "HTTP \(status)")
            }
        }
        return true
    }

    @objc private func openTask(_ sender: NSMenuItem) {
        guard let id = sender.representedObject as? String, !id.isEmpty else { return }
        activateDSH()
        sendSimple(["action": "open-session", "sessionId": id])
    }

    @objc private func newChat() {
        activateDSH()
        sendSimple(["action": "new-session"])
    }

    @objc private func openApp() {
        activateDSH()
    }

    @objc private func reloadPage() {
        activateDSH()
        sendSimple(["action": "refresh"])
    }

    @objc private func setMode(_ sender: NSMenuItem) {
        guard let mode = sender.representedObject as? String else { return }
        sendSimple(["action": "set-mode", "mode": mode])
    }

    private func requestAppAction(_ action: String) {
        // The cached activeCount may be stale. Always let the Host make the
        // authoritative activity check first; it answers 409 active-tasks when
        // confirmation is actually required.
        if let state = state, state.activeCount > 0 {
            _ = confirmActiveAction(action)
            return
        }
        send(["action": action, "confirmed": false]) { [weak self] status, message in
            guard let self = self else { return }
            if status == 409 && message == "active-tasks" {
                _ = self.confirmActiveAction(action)
            } else if status < 200 || status >= 300 {
                self.showError(message ?? "HTTP \(status)")
            }
        }
    }

    @objc private func restartApp() {
        requestAppAction("restart")
    }

    @objc private func quitApp() {
        requestAppAction("quit")
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let delegate = AppDelegate()
app.delegate = delegate
app.run()
