// 4. 연산
// 1단계: 10 안에서 세기·모으기·가르기·덧셈·뺄셈 / 2단계: 20 안, 10 넘는 덧셈, 전·후 수 / 3단계: 이야기 문제
const M = (id, title, guide, spec, min = 5) => ({ id, title, type: 'math', min, guide, ...spec });

export default {
  1: [
    M('math-1-1', '10칸 틀 세기', '동그라미가 몇 개인지 세어요. 위 줄은 5칸이에요!', { kinds: ['count'], count: 5, min: 3, max: 10 }),
    M('math-1-2', '10이 되려면?', '10칸을 채우려면 몇 개가 더 필요할까요?', { kinds: ['make10'], count: 5 }),
    M('math-1-3', '가르기', '한 묶음을 두 접시로 나눠요.', { kinds: ['split'], count: 5, max: 10 }),
    M('math-1-4', '그림 덧셈', '두 묶음을 모으면 몇 개일까요?', { kinds: ['add'], count: 5, max: 10 }),
    M('math-1-5', '지우며 빼기', '없어진 것을 빼고 남은 것을 세어요.', { kinds: ['sub'], count: 5, max: 10 }),
    M('math-1-6', '덧셈 뺄셈 섞기', '더할까요, 뺄까요? 기호를 잘 봐요.', { kinds: ['add', 'sub'], count: 6, max: 10 }),
    M('math-1-7', '많을까 적을까', '어느 쪽이 더 많은지, 더 적은지 찾아요.', { kinds: ['compare'], count: 5, max: 10 }),
    M('math-1-8', '이야기 문제', '문제를 소리 내어 읽고 그림을 보며 풀어요.', { kinds: ['word'], count: 4, max: 10, types: ['join', 'leave'] }, 6),
  ],
  2: [
    M('math-2-1', '바로 앞의 수, 바로 뒤의 수', '"전(앞)"과 "다음(뒤)"을 잘 듣고 수를 찾아요.', { kinds: ['order'], count: 6, max: 20 }),
    M('math-2-2', '10을 넘는 덧셈', '10칸 틀 두 개로 세어요. 10을 먼저 채우면 쉬워요.', { kinds: ['add'], count: 5, max: 18, maxB: 9 }),
    M('math-2-3', '20 안의 뺄셈', '없어진 것을 빼고 남은 것을 세어요.', { kinds: ['sub'], count: 5, max: 18, maxB: 8 }),
    M('math-2-4', '빈칸에 들어갈 수', '□에 몇이 들어가야 할까요?', { kinds: ['missing'], count: 5, max: 12 }),
    M('math-2-5', '가르기와 모으기', '나누고 모으기를 번갈아 해요.', { kinds: ['split', 'add'], count: 6, max: 12 }),
    M('math-2-6', '이야기 문제 (전·후)', '"전에", "후에"를 잘 읽고 풀어요.', { kinds: ['word'], count: 4, max: 12, types: ['before', 'join', 'leave'] }, 6),
  ],
  3: [
    M('math-3-1', '이야기 문제: 더하기', '문제를 읽고 식을 생각해요.', { kinds: ['word'], count: 4, max: 15, types: ['join', 'before'] }, 6),
    M('math-3-2', '이야기 문제: 빼기', '남은 것, 더 많은 것을 찾아요.', { kinds: ['word'], count: 4, max: 15, types: ['leave', 'diff'] }, 6),
    M('math-3-3', '이야기 문제 섞기', '더할까요, 뺄까요? 문제에서 단서를 찾아요.', { kinds: ['word'], count: 5, max: 15, types: ['join', 'leave', 'before', 'diff'] }, 7),
    M('math-3-4', '수의 순서', '앞의 수, 뒤의 수를 찾아요.', { kinds: ['order', 'missing'], count: 6, max: 20 }),
    M('math-3-5', '20 안의 덧셈·뺄셈', '그림 없이도 해 볼까요? 어려우면 힌트를 눌러요.', { kinds: ['add', 'sub'], count: 6, max: 20, maxB: 9 }),
  ],
};
