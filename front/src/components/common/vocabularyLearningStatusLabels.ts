const en = {
  overview: 'Overview', assessment: 'Overall assessment',
  gradeWeak: 'Weak', gradeAverage: 'Average', gradeGood: 'Good', gradeVeryGood: 'Very good', gradeExcellent: 'Excellent',
  title: 'Vocabulary learning status', untrained: 'Not practiced', learning: 'In progress',
  achieved: 'Achieved', review: 'Needs review', unavailable: 'Not applicable',
  loading: 'Loading progress…', failed: 'Could not load progress', retry: 'Tap to retry',
  practice: 'Practice skills', smart: 'Smart review (SRS)', skills: 'Skills achieved',
  meaning: 'Meaning / flashcard', typing: 'Typing', pronunciation: 'Pronunciation',
  image_guess: 'Picture guessing', ball_shooting: 'Ball shooting', snake: 'Snake game', listening: 'Listening',
  attempts: 'Attempts', correct: 'Correct', wrong: 'Incorrect', forgot: 'Times forgotten',
  scheduledForgot: 'Scheduled reviews', extraForgot: 'Extra practice',
  again: 'Forgot', hard: 'Hard', good: 'Good', easy: 'Easy', last: 'Last rating',
  noImage: 'No image available', legacy: 'No listening practice yet',
  penalty: 'Error penalty', points: 'pts',
  formula: '65% practice · 35% SRS, minus error penalty. Skill = correct / (max(3, correct) + wrong). Achieved: ≥80%.',
  explanation: 'The combined score is reduced by 25% × wrong / (all practice attempts + 3). SRS: Forgot = 0, Hard = ½, Good/Easy = 1, divided by at least 3 reviews. Based on saved results, not a formal proficiency score.',
}
type Labels = typeof en
const vi: Labels = {
  overview: 'Tổng quan', assessment: 'Đánh giá chung',
  gradeWeak: 'Yếu', gradeAverage: 'Trung bình', gradeGood: 'Tốt', gradeVeryGood: 'Rất tốt', gradeExcellent: 'Cực tốt',
  title: 'Trạng thái học từ vựng', untrained: 'Chưa luyện', learning: 'Đang luyện',
  achieved: 'Đã đạt', review: 'Cần ôn lại', unavailable: 'Không áp dụng',
  loading: 'Đang tải tiến độ…', failed: 'Không tải được tiến độ', retry: 'Nhấn để thử lại',
  practice: 'Kỹ năng luyện tập', smart: 'Luyện thông minh (SRS)', skills: 'Kỹ năng đã đạt',
  meaning: 'Nhớ nghĩa / Flashcard', typing: 'Gõ từ', pronunciation: 'Phát âm',
  image_guess: 'Đuổi hình bắt chữ', ball_shooting: 'Bắn bóng', snake: 'Rắn săn mồi', listening: 'Nghe',
  attempts: 'Lượt luyện', correct: 'Đúng', wrong: 'Sai', forgot: 'Số lần quên',
  scheduledForgot: 'Ôn đúng lịch', extraForgot: 'Luyện thêm',
  again: 'Quên', hard: 'Khó', good: 'Tốt', easy: 'Dễ', last: 'Đánh giá gần nhất',
  noImage: 'Từ chưa có ảnh', legacy: 'Chưa có lượt luyện nghe',
  penalty: 'Giảm do sai', points: 'điểm',
  formula: '65% luyện tập · 35% SRS, trừ mức giảm do sai. Kỹ năng = đúng / (max(3, đúng) + sai). Đạt từ 80%.',
  explanation: 'Điểm tổng hợp giảm theo hệ số 25% × số sai / (tổng lượt luyện + 3). SRS: Quên = 0, Khó = ½, Tốt/Dễ = 1, chia cho tối thiểu 3 lượt ôn. Dựa trên kết quả đã lưu, không phải chứng nhận năng lực.',
}
const ko: Labels = {
  overview: '종합', assessment: '종합 평가',
  gradeWeak: '부족', gradeAverage: '보통', gradeGood: '양호', gradeVeryGood: '매우 좋음', gradeExcellent: '탁월',
  title: '단어 학습 상태', untrained: '미연습', learning: '학습 중',
  achieved: '달성', review: '복습 필요', unavailable: '해당 없음',
  loading: '진행 상황 로딩 중…', failed: '진행 상황을 불러오지 못했습니다', retry: '눌러서 다시 시도',
  practice: '연습 능력', smart: '스마트 복습 (SRS)', skills: '달성한 능력',
  meaning: '뜻 / 플래시카드', typing: '타이핑', pronunciation: '발음',
  image_guess: '그림 맞히기', ball_shooting: '공 쏘기', snake: '뱀 게임', listening: '듣기',
  attempts: '연습 횟수', correct: '정답', wrong: '오답', forgot: '잊은 횟수',
  scheduledForgot: '정기 복습', extraForgot: '추가 연습',
  again: '잊음', hard: '어려움', good: '좋음', easy: '쉬움', last: '최근 평가',
  noImage: '이미지 없음', legacy: '듣기 기록 없음',
  penalty: '오답 감점', points: '점',
  formula: '연습 65% · SRS 35%, 오답 감점 적용. 능력 = 정답 / (max(3, 정답) + 오답). 달성: ≥80%.',
  explanation: '종합 점수 감점률은 25% × 오답 / (전체 연습 + 3)입니다. SRS: 잊음 0, 어려움 ½, 좋음/쉬움 1, 최소 3회로 나눕니다. 저장 기록 기반 지표입니다.',
}
const zh: Labels = {
  overview: '总览', assessment: '综合评价',
  gradeWeak: '较弱', gradeAverage: '一般', gradeGood: '良好', gradeVeryGood: '很好', gradeExcellent: '极佳',
  title: '词汇学习状态', untrained: '尚未练习', learning: '学习中',
  achieved: '已达标', review: '需要复习', unavailable: '不适用',
  loading: '正在加载进度…', failed: '无法加载进度', retry: '点击重试',
  practice: '练习能力', smart: '智能复习（SRS）', skills: '已达标能力',
  meaning: '词义 / 闪卡', typing: '拼写', pronunciation: '发音',
  image_guess: '看图猜词', ball_shooting: '射球', snake: '贪吃蛇', listening: '听力',
  attempts: '练习次数', correct: '正确', wrong: '错误', forgot: '遗忘次数',
  scheduledForgot: '计划复习', extraForgot: '额外练习',
  again: '忘记', hard: '困难', good: '良好', easy: '简单', last: '最近评价',
  noImage: '没有图片', legacy: '没有听力记录',
  penalty: '错误扣分', points: '分',
  formula: '65% 练习 · 35% SRS，扣除错误影响。技能 = 正确 / (max(3, 正确) + 错误)。达标：≥80%。',
  explanation: '综合分扣减比例为 25% × 错误次数 / (总练习次数 + 3)。SRS：忘记 0，困难 ½，良好/简单 1，除以至少 3 次复习。根据已保存记录计算。'
}
// Display-only interpretation of the authoritative server score. Keep evidence
// and the recent-forgetting flag distinct from the five quality bands.
export const LEARNING_GRADE_KEYS = ['gradeWeak', 'gradeAverage', 'gradeGood', 'gradeVeryGood', 'gradeExcellent'] as const
export function vocabularyLearningGrade(score: number, hasEvidence: boolean) {
  const level = !hasEvidence ? 0 : score >= 90 ? 5 : score >= 80 ? 4 : score >= 60 ? 3 : score >= 40 ? 2 : 1
  const key = level === 0 ? 'untrained' as const : LEARNING_GRADE_KEYS[level - 1]!
  return { level, key }
}

export function vocabularyLearningStatusLabels(locale: string): Labels {
  return locale.startsWith('vi') ? vi : locale.startsWith('ko') ? ko : locale.startsWith('zh') ? zh : en
}
