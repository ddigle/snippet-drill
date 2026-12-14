# 수식 스니펫 연습장

Obsidian [Latex Suite](https://github.com/artisticat1/obsidian-latex-suite) 1.14.6 스니펫으로 수식 입력을 연습하는 페이지예요.

- **수식 따라 치기**: 65문제 (기초·기호·미적분·행렬·긴 수식 등)
- **고교 공식 외우기**: 고교 공식 196개. 이름만 보고 공식을 쳐 보고, 모르면 `Ctrl + /`로 공식을 봐요.

스니펫 동작은 Latex Suite 1.14.6 기본 스니펫을 따르고, 미적분 스니펫(`ddt`, `\int`, `dint`, `oinf`, `infi`)만 `d x` 대신 `\dd x`를 써요.

## 사용

- 주소: https://ddigle.github.io/snippet-drill/
- **앱으로 설치**: Edge에서 주소를 열고 ⋯ → 앱 → "이 사이트를 앱으로 설치". 시작 메뉴와 작업 표시줄에 아이콘이 생기고 별도 창으로 열려요.
- **오프라인**: 한 번 열어 두면 인터넷 없이도 열려요. 오프라인에서는 웹 글꼴 대신 시스템 글꼴로 보일 수 있어요.
- 기록(정답률·연속 기록·범위 선택)은 이 브라우저에만 저장돼요. 기기마다 따로예요.

## 구조

| 경로 | 내용 |
|---|---|
| `src/template.html` | 페이지 뼈대와 CSS |
| `src/engine.js`, `src/macros.js` | Latex Suite 스니펫 흉내 엔진 |
| `src/problems.js` | 따라 치기 문제 |
| `src/formulas1.js` ~ `formulas7.js` | 고교 공식 (`FORMULA_CATS`, `FORMULAS`) |
| `src/app.js` | 화면 동작·채점 |
| `src/sw.js` | 오프라인 캐시 (서비스 워커) 원본 |
| `docs/` | GitHub Pages가 내보내는 폴더 (빌드 결과, 아이콘, MathJax) |
| `tests/` | 헤드리스 Edge 테스트 |
| `tools/` | 아이콘 생성 |

## 수정하고 올리기

```sh
python build.py              # src/ → docs/index.html, docs/sw.js
python tests/run_tests.py    # 엔진·채점·UI 테스트 (Windows, Edge 필요)
git add -A && git commit -m "..." && git push
```

`docs/index.html`과 `docs/sw.js`는 직접 고치지 말고 `src/`를 고친 뒤 빌드하세요. 빌드할 때마다 캐시 버전이 바뀌어서, 설치한 앱도 다음 실행 때 새 버전을 받아요.

문제를 추가할 때 지켜야 할 것:
- `keys`를 모범 입력대로 시뮬레이션한 결과가 `tex`와 같아야 해요 (`tests/test.html`, `tests/test-f.html`이 확인).
- 숫자나 `^{2}` 바로 뒤의 `/`는 자동 분수가 돼요. 띄어쓰기를 한 칸 넣으세요.
- `xii`처럼 매크로 뒤에 글자가 붙으면 `\xi i`로 바뀌어요. `x_` 다음에 `i`처럼 나눠 치세요.

## 라이선스

`docs/vendor/mathjax/`는 [MathJax](https://www.mathjax.org/) 3.2.2이며 Apache License 2.0을 따라요 (`docs/vendor/mathjax/LICENSE`).
