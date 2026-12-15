#!/usr/bin/env python3
"""서버 규칙(online/src/rules.js + battle.js)을 게임 HTML 안의 LOCAL_ENGINE 블록으로 다시 복사한다.
사용: python3 embed_local_engine.py <armor_chess_1946-vNN.html> <online 폴더 경로>
  - HTML의 `/* ===== LOCAL_ENGINE_BEGIN =====` ~ `/* ===== LOCAL_ENGINE_END ===== */` 사이를 통째로 교체한다.
  - import/export만 제거하고 IIFE로 감싼다(전역 이름과 충돌 방지). 서버 규칙을 바꾼 뒤 반드시 실행할 것.
  - --check 를 붙이면 파일을 바꾸지 않고 '현재 내장본이 서버 소스와 같은지'만 확인한다(같으면 종료코드 0)."""
import re, sys

def build(online_dir):
    rules = open(online_dir + '/src/rules.js', encoding='utf-8').read()
    battle = open(online_dir + '/src/battle.js', encoding='utf-8').read()
    rules = re.sub(r'^export\s+', '', rules, flags=re.M)
    battle = re.sub(r"^import .*?;\n", '', battle, flags=re.M)
    battle = re.sub(r'^export\s+', '', battle, flags=re.M)
    body = rules + '\n' + battle
    return ('''/* ===== LOCAL_ENGINE_BEGIN =====
   서버(online/src/rules.js + battle.js)와 같은 규칙 엔진을 그대로 복사한 것 (import/export만 제거, IIFE로 감싸 전역 이름과 충돌하지 않게 함).
   AI 대전은 이 엔진으로 서버 없이 규칙·주사위를 판정한다. 서버 규칙을 바꾸면 이 블록도 같은 내용으로 다시 만들어야 한다(개발 노트 참조). */
const LocalEngine = (function () {
''' + body + '''
  return { RULES_VERSION, validateFormation, createUnits, createBattle, beginBattle, applyAction,
    rawTargets, canAttack, canMove, canRotate, hitAspect, evasionCells, moveCost, isBonusUnit, burstSize,
    VEC, DIRS, stepDir, pathHasHomewardStep, CLASS_STATS, MOVE_COST };
})();
/* ===== LOCAL_ENGINE_END ===== */''')

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    if len(args) != 2:
        print(__doc__); sys.exit(2)
    html_path, online_dir = args
    html = open(html_path, encoding='utf-8').read()
    m = re.search(r'/\* ===== LOCAL_ENGINE_BEGIN =====.*?/\* ===== LOCAL_ENGINE_END ===== \*/', html, re.S)
    if not m:
        print('LOCAL_ENGINE 블록을 찾지 못했습니다.'); sys.exit(2)
    new = build(online_dir)
    same = (m.group(0) == new)
    if check:
        print('내장 엔진 = 서버 소스' if same else '내장 엔진이 서버 소스와 다릅니다 → 이 스크립트를 --check 없이 실행하세요.')
        sys.exit(0 if same else 1)
    if same:
        print('이미 최신입니다.'); return
    open(html_path, 'w', encoding='utf-8').write(html[:m.start()] + new + html[m.end():])
    print('LOCAL_ENGINE 블록을 갱신했습니다.')

main()
