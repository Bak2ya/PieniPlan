<p align="center">
  <img src="assets/pieniplan-logo-github.png" width="144" alt="PieniPlan icon">
</p>

# PieniPlan

**Small Web Floor Plan Editor**  
**Plan simply. Draft precisely.**

PieniPlan은 브라우저에서 빠르게 평면을 만들고, 필요하면 같은 도면을 CAD 방식으로 더 정밀하게 다룰 수 있는 웹 도면 편집기입니다.

처음에는 **Facility Manager에서 사용할 간단한 시설 평면을 만들기 위한 도구**로 시작했으며, 이후 같은 도면을 Plan Mode와 CAD Mode에서 함께 다룰 수 있는 편집기로 발전했습니다.

- **바로 실행:** https://bak2ya.github.io/PieniPlan/
- **GitHub:** https://github.com/Bak2ya/PieniPlan

> **Plan Mode는 편하고 단순하게, CAD Mode는 CAD답게.**

Plan Mode와 CAD Mode는 같은 도면과 실제 좌표를 공유하며, 작업 중 언제든 서로 전환할 수 있습니다.

## 시작하기

[웹에서 PieniPlan 열기](https://bak2ya.github.io/PieniPlan/) · [사용 안내](docs/USAGE.md) · [변경 내역](CHANGELOG.md)

- **Plan Mode**에서 벽, 문, 창, 기둥과 공간을 만들고 날짜별 변경 도면을 관리합니다.
- **CAD Mode**에서 DXF 도면을 편집하고 치수, 레이어, 스냅을 이용해 정밀하게 작업합니다.
- 편집을 이어갈 때는 **PPRJ**로 저장하고 건축 공간과 도면 이력을 교환할 때는 **PPKG**를 사용합니다.

## 저장소 안내

| 위치 | 내용 |
|---|---|
| [index.html](index.html) | 웹 앱 시작점 |
| [src](src/) | 앱 실행 코드, 편집 화면, 언어와 스타일 |
| [modules](modules/) | CAD, Plan, 파일 교환 및 화면 기능 |
| [assets](assets/) | 앱 아이콘과 디자인 자료 |
| [samples](samples/) | 연습용 프로젝트 |
| [workers](workers/) | 백그라운드 처리 |
| [vendor](vendor/) | 외부 라이브러리와 아이콘 · [라이선스 안내](THIRD_PARTY_LICENSES.md) |
| [docs](docs/) | 사용자 설명서 |

로컬에서 실행하려면 Python 3가 설치된 환경에서 저장소 루트에서 아래 명령을 실행하고 [로컬 앱](http://127.0.0.1:8000/)을 엽니다.

```sh
python -m http.server 8000 --bind 127.0.0.1
```
