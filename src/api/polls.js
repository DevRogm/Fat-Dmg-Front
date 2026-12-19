import { request } from './client'

/**
 * @typedef {{ tank_type: string, tank_tier: number }} PollChoice
 * @typedef {{ tank_type: string, tank_tier: number, votes: number }} PollResult
 * @typedef {{ id: number, title: string, start_date: string, end_date: string,
 *   has_voted: boolean, my_vote: PollChoice|null, can_vote: boolean,
 *   voters_count: number, registered_players: number, results: PollResult[] }} Poll
 * (results zawiera tylko kombinacje wybrane co najmniej raz)
 */

/**
 * Aktualna sonda z wynikami albo null (brak aktywnej sondy lub trwa/jest zaplanowany event).
 * @returns {Promise<Poll|null>}
 */
export const getCurrentPoll = () => request('polls/current/')

/**
 * Oddaje głos. Głosu nie da się zmienić. Zwraca zaktualizowaną sondę.
 * @param {number} pollId
 * @param {PollChoice} choice
 * @returns {Promise<Poll>}
 */
export const votePoll = (pollId, choice) =>
  request(`polls/${pollId}/vote/`, { method: 'POST', body: choice })
