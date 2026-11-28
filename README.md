# 자동차공학 term project

**성북03 전기 마을버스의 언덕 재출발을 위한 동력계 설계**  
아주대학교 자동차공학기초 MECH3313 · 권용민

[웹에서 직접 실험하기](https://flyingdogpoobug.github.io/automotive-engineering-term-project/) · [실제 Simulink 실행 영상](https://www.youtube.com/watch?v=ZNxI2dUQ5y4) · [설계 보고서](https://flyingdogpoobug.github.io/automotive-engineering-term-project/report.html) · [원본 모델과 실험 자료 내려받기 (ZIP)](https://github.com/FlyingDogPooBug/automotive-engineering-term-project/archive/refs/heads/main.zip)

북정마을삼거리 정류장을 떠난 뒤 40 m의 지도 추정 평균 경사는 11.8%다. 제안차는 운행차와 같은 7.25 m급 차체에 최대 150 kW 모터, 19.2:1 고정 감속기, 215/75R17.5 타이어를 조합했다. 출발 요청부터 10 km/h까지 6초 이내, 최대 뒤밀림 10 cm 이내를 재출발 목표로 삼았다.

## 두 가지 실험

| 실험 | 비교하는 조건 | Simulink 결과 |
|---|---|---|
| [감속비를 바꿔 재출발](https://flyingdogpoobug.github.io/automotive-engineering-term-project/?demo=ratio) | 만차 6,675 kg와 11.8% 경사를 고정하고 12:1과 19.2:1을 비교 | 10 km/h 도달 6.50초 / 4.37초 |
| [차속 보정의 효과](https://flyingdogpoobug.github.io/automotive-engineering-term-project/?demo=feedback) | 실제 시험 조건 6,675 kg·12.8%, 제어기 추정 5,775 kg·9.8%에서 보정 전후 비교 | 도달 9.17초 / 5.24초, 6초 후 수평 이동 3.54 m / 7.38 m |

웹 실험에서 **선택 조건 실행**을 누른 뒤 감속비나 승객 수, 도로 경사를 바꿔 다시 실행하면 두 차속 곡선을 비교할 수 있다. 웹 모델은 입력값으로 종방향 운동을 다시 계산한다. [네 가지 기준 조건의 Simulink 대조 결과](validation/browser-vs-simulink.csv)

## 원본과 계산 근거

- [Simulink 모델과 실행 창](models/) — ZIP을 풀고 MATLAB R2024b와 Simulink에서 `models`를 현재 폴더로 선택한 뒤 `sb03_live`를 실행한다. 웹 실험은 브라우저만 있으면 된다.
- [녹화에 사용한 시계열 및 검증표](data/) — 네 개의 재출발 CSV에서 `t`는 모델 시간(s), `x`는 정류장 기준 수평 이동(m), `v`는 차속(km/h)이다. 감속비별 여유, 축하중, 승객 수·경사 조합별 통과 결과도 함께 제공한다.
- [구동 모델 계산식](assets/model.js) — 수업의 종방향 힘 평형, 모터의 토크·출력·회전수 한계, 타이어 접지 한계, 제동 해제와 차속 보정을 반영했다.

도달시간은 제안차의 모델 계산값이다. 실제 성북03 차량과의 성능 비교에는 같은 시험로에서의 계측이 필요하다. 노선·차량·타이어 자료와 논문, 차체·구동계에 적용한 가정은 [설계 보고서](https://flyingdogpoobug.github.io/automotive-engineering-term-project/report.html)에 정리했다.
