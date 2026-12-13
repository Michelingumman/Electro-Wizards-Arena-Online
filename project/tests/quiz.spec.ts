import { test, expect } from '@playwright/test';
import type { Player } from '../src/types/game';
import { quizMove, startQuiz, questionId } from '../src/utils/quiz';
import { roomLimit } from '../src/config/modes';

const people = Array.from({length: 30}, (_, i) => ({ id: 'guest' + i, name: 'S' + i } as Player));
test('Six players – exact team averages separate close guesses and preserve genuine ties', () => {
  const six = people.slice(0, 6);
  function run(guesses: number[], yes: number) {
    let q = startQuiz(six, 2);
    for (const [i, guess] of guesses.entries())
      q = quizMove(q, { type: 'vote', yes: i < yes, guess }, six[i].id, i === 0, six);
    return q.result!;
  }
  const result = run([5,4,4,4,4,4], 6);
  expect(result.guesses['Rävarna']).toBeCloseTo(13 / 3);
  expect(result.winners).toEqual(['Rävarna']);
  expect(run([3,5,4,4,4,4], 4).winners).toEqual(['Rävarna', 'Hajarna']);
});
test('Gissa gänget – 30 voters, individual ties, stale, duplicate and unauthorized moves', () => {
  expect(roomLimit('derby')).toBe(30);
  expect(roomLimit('can-cup')).toBe(10);
  let q = startQuiz(people,0);
  const old = questionId(q);
  expect(() => quizMove(q, {type:'skip'},people[2].id,false,people)).toThrow('värden');
  q = quizMove(q,{type:'skip'},people[0].id,true,people);
  expect(questionId(q)).not.toBe(old);
  for(const [i,p] of people.entries()) {
    const move = {type:'vote', yes: i < 10, guess:i < 2 ? 10 : 9} as const;
    q = quizMove(q,move,p.id,i===0,people);
    expect(() => quizMove(q,move,p.id,i===0,people)).toThrow('låst');
    if(i < 29) expect(q.result).toBeNull();
  }
  expect(q.yes).toBe(10);
  expect(q.scores).toEqual({guest0:1,guest1:1});
  expect(q.result?.winners).toEqual(['guest0','guest1']);
  const next = quizMove(q,{type:'next'},people[0].id,true,people);
  expect(next.guesses).toEqual({});
  expect(next.scores).toEqual(q.scores);
  expect(next.yes).toBe(0);
});

test('Gissa gänget – six teams, missing answers and early host reveal', () => {
  let q = startQuiz(people,6);
  expect(new Set(Object.values(q.teams)).size).toBe(6);
  q = quizMove(q, {type:'vote',yes:true,guess:1},people[1].id,false,people);
  expect(() => quizMove(q,{type:'show'},people[0].id,true,people)).toThrow('två');
  q = quizMove(q, {type:'vote',yes:false,guess:0},people[0].id,true,people);
  expect(() => quizMove(q,{type:'show'},people[1].id,false,people)).toThrow('värden');
  q = quizMove(q,{type:'show'},people[0].id,true,people);
  expect(q.result?.winners).toEqual([q.teams[people[1].id]]);
  expect(() => quizMove(q,{type:'vote',yes:true,guess:2},people[2].id,false,people)).toThrow('låst');
});
