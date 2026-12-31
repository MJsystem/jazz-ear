# 귀와 손

듣는 곡에 바로 코드로 반주하는 귀와 손을 기르는 피아노 연습 앱. 빌드 없는 정적 사이트다.

- `quiz.html` — 디그리 청음 퀴즈 (단음·코드·진행 도수 맞히기)
- `ear.html` — 청음 코스 (음 도수 → 코드 도수 → 진행. 정답률로 키·빠르기·기준을 자동 조절. 기록은 localStorage `ear.st`)
- `course.css` — 두 코스가 같이 쓰는 모양
- `course.html` — 코드 코스 (단원과 레슨, 복습 시기 계산, 연속 기록, 60초 도전. 기록은 localStorage `course.st`)
- `scale.html` — 스케일 드릴 (12키 메이저, 손가락 번호, 보고 치기 → 안 보고 치기 → 두 옥타브 → 양손, 느려진 자리 알려 주기. 기록은 localStorage `scale.st`)
- `drill.html` — 12키 코드 드릴 (코드 이름·키와 도수를 보고 건반으로 잡기, 코드의 3·7·9음 찾기, 아르페지오, 보이싱 펼치기·얹기·이어 잡기, 내 곡 코드로만 풀기, Web MIDI)
- `play.html` — 반주 연습 (노래에 맞춰 치면 MIDI 로 음마다 채점, 악보에 표시, 한 줄씩 정복, 구간·빠르기·카운트 직접 고르기. 기록은 localStorage `play.st`). 음원과 악보는 공개하지 않는다. 비공개 저장소 jazz-ear-log 의 `songs/` 에서 기록 열쇠로 받아 IndexedDB `play-along` 에 둔다. 악보가 화면을 채우고 조절은 서랍에 있다. 「합주 보기」는 피아노 연결 없이 악보만 한 장씩 넘긴다(누르기·밀기·페달). 손번호와 별표는 localStorage `play.fg` 와 비공개 저장소 `state/` 를 맞추고, 시범 연주는 `piano/` 의 소리로 악보를 들려준다(아래 「시범 연주 규칙」)
- `solo.html` — 독주 연습(피아노 연주곡). 시범 듣기, 기다려 주기, 박자 맞추기 세 방법에 반복할 마디, 칠 것(멜로디·베이스·왼손·오른손·두 손), 빠르기, 채점 기준(악보 그대로·코드만), 틀 배우기를 고른다. 「악보 가리기」 는 코드 이름만 남기고, 「아무 마디」 는 연습한 마디에서 시작 자리를 골라 준다. 「코멘트」 로 악보의 한 자리에 글을 달고, 작은 단추를 누르면 전문이 열린다(`solo.cm`, 비공개 저장소 `state/comments-<곡>.json` 으로 기기끼리 맞춘다). 기록은 localStorage `solo.st`. 악보는 비공개 저장소의 `songs/secondrun.json` 을 기록 열쇠로 받아 IndexedDB `solo` 에 둔다. 악보를 고치면 `solo.html` 의 `CATALOG.v` 와 만드는 쪽의 `v` 를 같이 올린다
- `solo-judge.js` — 독주 연습의 채점 계산. 고치면 `node solo-judge.test.js` 를 돌린다(비공개 저장소가 옆 폴더에 있어야 한다)
- `piano/` — 시범 연주 소리. Salamander Grand Piano V3 (Alexander Holm, [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/)) 를 짧게 줄인 것. 만드는 법은 jazz-ear-log 의 `songs/build_piano.py`
- `count/` — 시작 전에 세는 목소리 「일 이 삼 사」. Supertonic 3 로 만든 합성 음성. 만드는 법은 jazz-ear-log 의 `songs/build_count.py`
- `voicing.html` — 보이싱 비교 듣기 (한 음 얹기·펼치기·진행을 기본과 번갈아 듣기)
- `log.js` — 연습 기록을 비공개 저장소로 보내기 (열쇠는 기기에만 있고 이 저장소에는 없다)
- `sw.js`, `manifest.webmanifest` — 홈 화면 앱과 오프라인

주소: https://mjsystem.github.io/jazz-ear/

## 시범 연주 규칙

반주 음원이 있는 화면의 시범 연주는 반드시 이렇게 만든다. 2026-12-30 에 정했다.

- **시범 악기를 반주에 미리 섞어 한 음원으로 튼다.** 반주는 `<audio>`, 피아노는 Web Audio 처럼 따로 틀지 않는다. 두 소리가 나가는 길의 지연이 달라 시범이 반주보다 늦게 들린다.
- **섞은 음원은 기기에 저장하고 다시 쓴다.** 같은 곡과 같은 설정은 처음 한 번만 기다린다. play.html 은 IndexedDB `play-mix` 에 곡마다 최근 설정 둘을 둔다.
- **섞는 계산이나 피아노 소리를 고치면 `MIX_V` 를, 곡을 고치면 곡의 `v` 를 올린다.** 안 올리면 기기가 옛 소리를 계속 튼다.
- **싱크는 나온 소리로 확인한다.** 예약한 시각이 아니라 섞은 음원에서 음마다 시작 시각을 재어 악보·반주와 견준다. 보통 5ms 안이어야 한다.

독주 연습(solo.html)은 반주 음원이 없어 섞을 것이 없다. 반주를 붙이면 이 규칙을 따른다.
