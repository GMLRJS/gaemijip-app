"""웹 화면 원본을 앱용 www/ 로 옮긴다.

원본은 비공개 서버 저장소의 web/ 에 있다. 기본 위치는 ~/Documents/gaemijip 이고,
다른 곳에 받아 두었으면 환경 변수 GAEMIJIP_SOURCE 로 알려 준다.
인증키, 초대 코드, 시세는 넣지 않는다.
"""
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(HERE, 'www')
FONT_PACKAGES = os.path.join(HERE, 'node_modules', '@fontsource')
SOURCE = os.path.abspath(os.path.expanduser(os.environ.get('GAEMIJIP_SOURCE', '~/Documents/gaemijip')))

sys.path.insert(0, SOURCE)
from build import load_page, stocks_script  # noqa: E402  (원본 위치를 정한 뒤에야 불러올 수 있다)

FONTS = {
    'do-hyeon': ('korean-400', 'latin-400'),
    'ibm-plex-sans-kr': ('korean-400', 'latin-400', 'korean-500', 'latin-500', 'korean-700', 'latin-700'),
}

CONFIG = '''// make.py가 만든 앱용 설정. 화면은 앱 안에 있고 데이터만 서버에서 받는다
window.GAEMI_APP = 1;
window.GAEMI_BASE = 'https://gaemi.ddlog.kr/';
window.GAEMI_API = 'https://gaemi.ddlog.kr/api';
'''

# 웹 페이지가 아니라 앱처럼 느껴지게: 화면 확대, 글자 선택, 누를 때 번쩍임을 막는다
APP_CSS = '''/* make.py가 만든 앱 전용 스타일 */
html {
  -webkit-text-size-adjust: 100%;
}
body {
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
input {
  -webkit-user-select: text;
  user-select: text;
}
'''


def read(*path):
    with open(os.path.join(*path), encoding='utf-8') as f:
        return f.read()


def write(name, text):
    with open(os.path.join(WWW, name), 'w', encoding='utf-8') as f:
        f.write(text)


def replace_once(text, old, new):
    """원본이 바뀌어 고칠 자리를 못 찾으면, 잘못된 앱을 만드는 대신 멈춘다."""
    if text.count(old) != 1:
        raise SystemExit('web/index.html에서 찾지 못함: ' + old)
    return text.replace(old, new)


def copy_fonts():
    """인터넷이 없어도 글꼴이 나오게 필요한 굵기만 앱에 넣고, fonts.css 내용을 돌려준다."""
    target = os.path.join(WWW, 'fonts')
    os.makedirs(target)
    css = ''
    for package, names in FONTS.items():
        folder = os.path.join(FONT_PACKAGES, package)
        for name in names:
            # 요즘 휴대폰은 모두 woff2를 읽으므로 예전 형식(woff)은 뺀다
            rules = re.sub(r",\s*url\([^)]*\.woff\)\s*format\('woff'\)", '', read(folder, name + '.css'))
            for file in re.findall(r'url\(\./files/([^)]+)\)', rules):
                shutil.copy(os.path.join(folder, 'files', file), target)
            css += rules.replace('./files/', 'fonts/')
    return css


def app_page():
    page = load_page(web=False)
    page = replace_once(page, 'initial-scale=1,', 'initial-scale=1,maximum-scale=1,user-scalable=no,')
    style = '<link rel="stylesheet" href="style.css" />'
    links = [style.replace('style.css', name) for name in ('fonts.css', 'app.css', 'style.css')]
    return replace_once(page, style, '\n    '.join(links))


def main():
    shutil.rmtree(WWW, ignore_errors=True)
    os.makedirs(WWW)

    write('fonts.css', copy_fonts())
    write('app.css', APP_CSS)
    write('config.js', CONFIG)
    write('stocks.js', stocks_script())
    write('index.html', app_page())
    shutil.copy(os.path.join(SOURCE, 'match.js'), WWW)
    shutil.copy(os.path.join(SOURCE, 'web', 'style.css'), WWW)
    shutil.copytree(os.path.join(SOURCE, 'web', 'js'), os.path.join(WWW, 'js'))

    size = sum(os.path.getsize(os.path.join(root, name)) for root, _, names in os.walk(WWW) for name in names)
    print(size // 1024, 'KB')


if __name__ == '__main__':
    main()
