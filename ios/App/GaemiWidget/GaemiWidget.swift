import SwiftUI
import WidgetKit

// 색은 앱과 같게
extension Color {
    init(hex: UInt32) { self.init(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }
    static let soil = Color(hex: 0x33232e), room = Color(hex: 0x4a3543), sign = Color(hex: 0xffd43b)
    static let soft = Color(hex: 0xd3bfcc), text = Color(hex: 0xf8eef4), sky = Color(hex: 0xbfe0f0), ink = Color(hex: 0x20151c)
}

struct Ant: Decodable { let n: String; let f: Int; let r: Int }
struct Nest: Decodable { let ants: [Ant]; let my: Ant?; let nick: String? }

struct Entry: TimelineEntry {
    let date: Date
    let st: String?      // in(땅속) · up(지상) · out(랭킹 안 함) · nil(앱 안 열어봄)
    let nick: String?
    let my: Ant?
    let mates: [Ant]     // 같은 층 다른 개미(등수 순)
}

let store = UserDefaults(suiteName: "group.kr.gaemijip.app")

func entry(_ date: Date = Date()) -> Entry {
    let st = store?.string(forKey: "st")
    guard let raw = store?.string(forKey: "data")?.data(using: .utf8), let n = try? JSONDecoder().decode(Nest.self, from: raw) else {
        return Entry(date: date, st: nil, nick: nil, my: nil, mates: [])
    }
    let mates = n.my.map { me in n.ants.filter { $0.f == me.f }.sorted { $0.r < $1.r } } ?? []
    return Entry(date: date, st: st, nick: n.my?.n ?? n.nick, my: n.my, mates: mates)
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry {
        Entry(date: Date(), st: "in", nick: "개미1", my: Ant(n: "개미1", f: 13, r: 2), mates: [Ant(n: "개미7", f: 13, r: 3), Ant(n: "존버왕", f: 13, r: 4)])
    }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(context.isPreview && store?.string(forKey: "data") == nil ? placeholder(in: context) : entry())
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let next = Date().addingTimeInterval(30 * 60)
        let done = { completion(Timeline(entries: [entry()], policy: .after(next))) }
        // 서버에서 다른 개미들 최신 위치 받기(읽기만 함). 실패하면 앱이 마지막에 넣은 값 그대로.
        guard let t = store?.string(forKey: "token"), let api = store?.string(forKey: "api"), !api.isEmpty, let url = URL(string: api + "/peek") else { return done() }
        var q = URLRequest(url: url, timeoutInterval: 10)
        q.httpMethod = "POST"
        q.setValue("application/json", forHTTPHeaderField: "content-type")
        q.httpBody = try? JSONSerialization.data(withJSONObject: ["token": t])
        URLSession.shared.dataTask(with: q) { data, res, _ in
            if let data, (res as? HTTPURLResponse)?.statusCode == 200,
               let o = try? JSONSerialization.jsonObject(with: data) as? [String: Any], (try? JSONDecoder().decode(Nest.self, from: data)) != nil {
                store?.set(String(data: data, encoding: .utf8), forKey: "data")
                if let st = o["st"] as? String { store?.set(st, forKey: "st") }
            }
            done()
        }.resume()
    }
}

/// 앱 개미를 단순하게 옮긴 모양
struct AntShape: View {
    var color: Color
    var queen = false
    var body: some View {
        Canvas { c, s in
            let w = s.width, h = s.height
            var legs = Path()
            for i in 0..<3 {
                let x = w * (0.42 + Double(i) * 0.09)
                legs.move(to: CGPoint(x: x, y: h * 0.55)); legs.addLine(to: CGPoint(x: x - w * 0.12 + Double(i) * w * 0.1, y: h * 0.95))
            }
            legs.move(to: CGPoint(x: w * 0.8, y: h * 0.38)); legs.addLine(to: CGPoint(x: w * 0.92, y: h * 0.08))
            legs.move(to: CGPoint(x: w * 0.84, y: h * 0.42)); legs.addLine(to: CGPoint(x: w * 1.0, y: h * 0.22))
            c.stroke(legs, with: .color(color), style: StrokeStyle(lineWidth: max(1, w * 0.05), lineCap: .round))
            c.fill(Path(ellipseIn: CGRect(x: 0, y: h * 0.25, width: w * 0.42, height: h * 0.44)), with: .color(color))
            c.fill(Path(ellipseIn: CGRect(x: w * 0.4, y: h * 0.36, width: w * 0.24, height: h * 0.24)), with: .color(color))
            c.fill(Path(ellipseIn: CGRect(x: w * 0.62, y: h * 0.28, width: w * 0.28, height: h * 0.28)), with: .color(color))
            if queen { c.draw(Text("👑").font(.system(size: h * 0.32)), at: CGPoint(x: w * 0.76, y: h * 0.12)) }
        }
        .frame(width: 26, height: 20)
    }
}

struct WidgetView: View {
    let e: Entry
    var body: some View {
        Group {
            switch (e.st, e.my) {
            case ("in", let me?): inside(me)
            case ("up", _): message("지상 탈출!", "땅 위에서 햇볕 쬐는 중", sky: true)
            case ("out", _): message(e.nick ?? "개미집", "랭킹에 참여하면 내 층이 보여요")
            default: message("개미집", "앱을 한 번 열면 내 개미가 여기 보여요")
            }
        }
        .modifier(Bg(color: e.st == "up" ? .sky : .soil))
    }

    func inside(_ me: Ant) -> some View {
        let shown = Array(e.mates.prefix(4))
        return VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("지하").font(.system(size: 13, weight: .bold, design: .rounded)).foregroundColor(.soft)
                Spacer()
                Text(me.r == 1 ? "여왕" : "\(me.r)등").font(.system(size: 15, weight: .heavy, design: .rounded)).foregroundColor(.sign)
            }
            Text("\(me.f)층").font(.system(size: 36, weight: .heavy, design: .rounded)).foregroundColor(.text).minimumScaleFactor(0.5).lineLimit(1)
            Spacer(minLength: 4)
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 3) {
                    AntShape(color: .sign, queen: me.r == 1)
                    ForEach(shown.indices, id: \.self) { i in AntShape(color: .soft, queen: shown[i].r == 1) }
                    Spacer(minLength: 0)
                }
                Text(mateLine(e.mates)).font(.system(size: 11, weight: .semibold)).foregroundColor(.soft).lineLimit(2)
            }
            .padding(6)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(RoundedRectangle(cornerRadius: 10).fill(Color.room))
        }
    }

    func mateLine(_ all: [Ant]) -> String {
        if all.isEmpty { return "이 층엔 나 혼자" }
        let names = all.prefix(2).map(\.n).joined(separator: " · ")
        return all.count > 2 ? names + " 외 \(all.count - 2)마리" : names
    }

    func message(_ title: String, _ sub: String, sky: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            AntShape(color: sky ? .ink : .sign)
            Text(title).font(.system(size: 20, weight: .heavy, design: .rounded)).foregroundColor(sky ? .ink : .text).lineLimit(1).minimumScaleFactor(0.6)
            Text(sub).font(.system(size: 12, weight: .semibold)).foregroundColor(sky ? .ink.opacity(0.7) : .soft)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct Bg: ViewModifier {
    let color: Color
    func body(content: Content) -> some View {
        if #available(iOS 17.0, *) { content.containerBackground(color, for: .widget) }
        else { content.padding(14).background(color) }
    }
}

@main
struct GaemiWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "GaemiWidget", provider: Provider()) { WidgetView(e: $0) }
            .configurationDisplayName("내 개미")
            .description("땅속 몇 층·몇 등인지, 같은 층 개미들")
            .supportedFamilies([.systemSmall])
    }
}
