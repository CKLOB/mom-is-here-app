// 디자인 시스템 검사: 화면 코드가 토큰·공용 컴포넌트를 벗어나면 실패한다.
// 규칙 근거: docs/design/design-system.md
// 꼭 필요한 예외는 그 줄 끝이나 바로 윗줄에 `ds-ok: 이유` 주석을 단다 (이유 필수).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const DIRS = ['app', 'src'];
// 토큰 정의, 그림 자체를 그리는 파일은 검사하지 않는다
const SKIP = [/^src\/shared\/config\//, /^src\/shared\/ui\/icon\//, /^src\/shared\/ui\/illust\//];
// 공용 컴포넌트 구현은 외곽선(입력 포커스·칩), RN Text, StyleSheet(Animated 위치)를 쓸 수 있다
const SHARED_UI = /^src\/shared\/ui\//;

const RULES = [
  {
    id: 'color',
    re: /['"`]#[0-9a-fA-F]{3,8}\b|\brgba?\(|\b(?:bg|text|border)-\[#/,
    msg: '색 값을 직접 쓰지 말고 토큰 클래스(bg-card, text-text-2 …)를 쓰세요',
  },
  {
    id: 'font',
    re: /\bfontWeight\s*[:=]|\bfont-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/,
    msg: '굵기는 <Text weight>로 (SUIT는 굵기별 파일이라 fontWeight·font-bold가 먹지 않아요)',
  },
  {
    id: 'text-size',
    re: /\btext-(?:xs|sm|base|lg|[2-9]?xl|\[\d)/,
    msg: '글자 크기는 <Text variant>로 (글자 크기 설정이 따라가요)',
  },
  {
    id: 'rn-text',
    re: /import\s*\{[^}]*\bText\b[^}]*\}\s*from\s*['"]react-native['"]/,
    msg: "RN Text 대신 '@/shared/ui'의 Text를 쓰세요",
    skip: SHARED_UI,
  },
  {
    id: 'stylesheet',
    re: /\bStyleSheet\.create\b/,
    msg: '스타일은 className(NativeWind)으로. 값이 계산될 때만 style을 쓰세요',
    skip: SHARED_UI,
  },
  {
    id: 'border',
    re: /\bborder(?:Top|Bottom|Left|Right)?Width\b|\bborder(?:-[trblxy])?(?:-\d)?(?=[\s'"`])/,
    msg: '외곽선으로 층을 나누지 않아요. 면 톤(page → card → inset)으로 나누세요',
    skip: SHARED_UI,
  },
  {
    id: 'radius',
    re: /\brounded(?:-[a-z]{1,2})?-\[/,
    msg: '라운드는 rounded-chip/tag/inset/cta/tile/card/sheet 토큰만',
  },
  {
    id: 'shadow',
    re: /\b(?:shadow(?:Color|Offset|Opacity|Radius)|elevation|boxShadow)\b|\bshadow(?:-(?:sm|md|lg|xl|2xl|inner|\[))?(?=[\s'"`])/,
    msg: '그림자는 일러스트에만 있어요. 카드·버튼에 그림자 금지',
  },
  {
    id: 'gradient',
    re: /expo-linear-gradient|LinearGradient|RadialGradient|\bbg-gradient-/,
    msg: '그라데이션은 일러스트(<Illust>)에만',
  },
  {
    id: 'dark-variant',
    re: /\bdark:[a-z[]/,
    msg: 'dark: 대신 토큰 클래스를 쓰세요. 라이트·다크 값은 ThemeProvider가 CSS 변수로 바꿔요',
  },
  {
    id: 'display',
    re: /variant=["']display["']/,
    msg: 'Display 크기는 첫 온보딩 화면에만. 화면 제목은 title, 카드 제목은 StepCard/Hero',
    allow: [/^src\/pages\/onboarding\//],
  },
  {
    id: 'extrabold',
    re: /weight=["']extrabold["']|font\(['"]extrabold['"]\)/,
    msg: '굵기는 bold(제목)·semibold(버튼)·medium(본문)까지만',
    allow: [/^src\/pages\/onboarding\//, SHARED_UI],
  },
  {
    id: 'svg',
    re: /from ['"]react-native-svg['"]/,
    msg: '아이콘은 <Icon name>(Wanted DS)만, 그림은 <Illust>만',
  },
  {
    id: 'icon-lib',
    re: /from ['"](?:@expo\/vector-icons|lucide|react-native-vector-icons|@tabler|@heroicons)/,
    msg: '다른 아이콘 세트를 섞지 마세요. 필요한 아이콘은 Wanted DS에서 src/shared/ui/icon/icons.ts에 추가',
  },
  {
    id: 'symbols',
    re: /from ['"]expo-symbols['"]/,
    msg: 'SF Symbols 대신 Wanted DS <Icon>을 쓰세요',
  },
];
const OK = /ds-ok:\s*\S/;

const files = [];
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).forEach((e) =>
    e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) && files.push(join(d, e.name)),
  );
DIRS.filter((d) => existsSync(join(ROOT, d))).forEach((d) => walk(join(ROOT, d)));

let bad = 0;
for (const f of files) {
  const rel = relative(ROOT, f).split(sep).join('/');
  if (SKIP.some((re) => re.test(rel))) continue;
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (OK.test(line) || (i > 0 && OK.test(lines[i - 1]))) return;
    for (const r of RULES) {
      if (r.skip?.test(rel) || r.allow?.some((re) => re.test(rel))) continue;
      const m = line.match(r.re);
      if (m) {
        bad++;
        console.log(`${rel}:${i + 1}  [${r.id}] ${m[0]}\n    → ${r.msg}`);
      }
    }
  });
}
if (bad) {
  console.log(`\n디자인 시스템 위반 ${bad}건`);
  process.exit(1);
}
console.log('디자인 시스템 검사 통과');
