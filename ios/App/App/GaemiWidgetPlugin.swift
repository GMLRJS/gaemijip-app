import Capacitor
import WidgetKit

/// 앱이 서버에서 받은 내 층·등수·개미 목록을 위젯과 같이 쓰는 저장소(App Group)에 넣는다.
@objc(GaemiWidgetPlugin)
public class GaemiWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GaemiWidgetPlugin"
    public let jsName = "GaemiWidget"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)]

    @objc func save(_ call: CAPPluginCall) {
        guard let d = UserDefaults(suiteName: "group.kr.gaemijip.app") else { return call.reject("저장소 없음") }
        for k in ["token", "api", "st", "data"] { d.set(call.getString(k), forKey: k) }
        d.set(Date().timeIntervalSince1970, forKey: "at")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
