// 전역 변수
let currentWords = [];
let currentQuestionIndex = 0;
let correctAnswers = 0;
let sessionId = '';
let currentMode = '';
let selectedAnswerIndex = -1;
let isAnswered = false;

// DOM 요소들
const mainMenu = document.getElementById('main-menu');
const studyArea = document.getElementById('study-area');
const resultArea = document.getElementById('result-area');
const studyRecordsView = document.getElementById('study-records-view');
const progressSection = document.getElementById('progress-section');
const flashcard = document.getElementById('flashcard');

// 학습 시작
async function startNewSession(mode) {
    currentMode = mode;
    currentQuestionIndex = 0;
    correctAnswers = 0;
    selectedAnswerIndex = -1;
    isAnswered = false;
    sessionId = 'session_' + Date.now();
    
    try {
        // 단어 데이터 가져오기
        const response = await fetch('tables/words?limit=50');
        const data = await response.json();
        
        if (!data.data || data.data.length === 0) {
            showNotification('단어 데이터가 없습니다', 'error');
            return;
        }
        
        // 랜덤으로 10개 단어 선택
        currentWords = shuffleArray(data.data).slice(0, 10);
        
        // UI 전환
        mainMenu.classList.add('hidden');
        studyArea.classList.remove('hidden');
        resultArea.classList.add('hidden');
        studyRecordsView.classList.add('hidden');
        progressSection.classList.remove('hidden');
        
        // 첫 번째 문제 표시
        showQuestion();
        
    } catch (error) {
        console.error('단어 데이터 로딩 오류:', error);
        showNotification('단어 데이터를 불러오는 중 오류가 발생했습니다', 'error');
    }
}

// 알림 표시
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `fixed top-4 right-4 z-50 p-3 rounded-lg shadow-lg fade-in ${
        type === 'error' ? 'bg-red-500 text-white' : 
        type === 'success' ? 'bg-emerald-500 text-white' : 
        'bg-blue-500 text-white'
    }`;
    notification.innerHTML = `
        <div class="flex items-center space-x-2 text-sm font-medium">
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    }, 2500);
}

// 배열 섞기
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// 문제 표시
function showQuestion() {
    if (currentQuestionIndex >= currentWords.length) {
        showResult();
        return;
    }
    
    const currentWord = currentWords[currentQuestionIndex];
    const wordText = document.getElementById('word-text');
    const meaningText = document.getElementById('meaning-text');
    
    // 단어 표시
    wordText.textContent = currentWord.word;
    meaningText.textContent = currentWord.meaning;
    
    // 플래시카드 초기화
    flashcard.classList.remove('flipped');
    isAnswered = false;
    selectedAnswerIndex = -1;
    
    // 4지선다 보기 생성
    const options = generateOptions(currentWord);
    displayOptions(options);
    
    // 진행 상태 업데이트
    updateProgress();
    
    // 다음 버튼 숨기기
    document.getElementById('next-btn').classList.add('hidden');
    
    // 보기 버튼 활성화
    enableOptionButtons();
}

// 4지선다 보기 생성
function generateOptions(correctWord) {
    const options = [correctWord];
    
    // 나머지 3개의 오답 선택
    const incorrectWords = currentWords.filter(word => word.id !== correctWord.id);
    const shuffledIncorrect = shuffleArray(incorrectWords);
    
    for (let i = 0; i < Math.min(3, shuffledIncorrect.length); i++) {
        options.push(shuffledIncorrect[i]);
    }
    
    // 보기 섞기
    return shuffleArray(options);
}

// 보기 표시
function displayOptions(options) {
    for (let i = 0; i < 4; i++) {
        const optionElement = document.getElementById(`option-${i}`);
        const optionBtn = optionElement.closest('.option-btn');
        
        if (i < options.length) {
            optionElement.textContent = options[i].meaning;
            optionBtn.style.display = 'block';
            optionBtn.dataset.wordId = options[i].id;
            optionBtn.classList.remove('correct', 'incorrect');
        } else {
            optionBtn.style.display = 'none';
        }
    }
}

// 답안 선택
function selectAnswer(index) {
    if (isAnswered) return;
    
    selectedAnswerIndex = index;
    isAnswered = true;
    
    const currentWord = currentWords[currentQuestionIndex];
    const selectedOption = document.querySelector(`#option-${index}`).closest('.option-btn');
    const correctOption = document.querySelector(`[data-word-id="${currentWord.id}"]`);
    
    // 정답 확인
    const isCorrect = selectedOption.dataset.wordId === currentWord.id;
    
    if (isCorrect) {
        correctAnswers++;
        selectedOption.classList.add('correct');
        showNotification('정답입니다', 'success');
    } else {
        selectedOption.classList.add('incorrect');
        correctOption.classList.add('correct');
        showNotification('오답입니다', 'info');
    }
    
    // 플래시카드 뒤집기
    setTimeout(() => {
        flashcard.classList.add('flipped');
    }, 600);
    
    // 다음 버튼 표시
    setTimeout(() => {
        document.getElementById('next-btn').classList.remove('hidden');
    }, 1600);
    
    // 보기 버튼 비활성화
    disableOptionButtons();
}

// 보기 버튼 활성화/비활성화
function enableOptionButtons() {
    const buttons = document.querySelectorAll('#quiz-options button');
    buttons.forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
    });
}

function disableOptionButtons() {
    const buttons = document.querySelectorAll('#quiz-options button');
    buttons.forEach(btn => {
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
    });
}

// 다음 문제
function nextQuestion() {
    currentQuestionIndex++;
    showQuestion();
}

// 진행 상태 업데이트
function updateProgress() {
    const progress = ((currentQuestionIndex + 1) / currentWords.length) * 100;
    document.getElementById('progress-bar').style.width = progress + '%';
    document.getElementById('progress-text').textContent = `${currentQuestionIndex + 1} / ${currentWords.length}`;
}

// 결과 표시
async function showResult() {
    const score = Math.round((correctAnswers / currentWords.length) * 100);
    
    // 결과 UI 업데이트
    document.getElementById('correct-count').textContent = correctAnswers;
    document.getElementById('total-count').textContent = currentWords.length;
    document.getElementById('score-percentage').textContent = score;
    
    // 결과 메시지
    let message = '';
    if (score >= 90) {
        message = '훌륭합니다!';
    } else if (score >= 80) {
        message = '잘하셨습니다!';
    } else if (score >= 70) {
        message = '괜찮습니다!';
    } else if (score >= 60) {
        message = '노력이 필요합니다!';
    } else {
        message = '더 연습하세요!';
    }
    showNotification(message, score >= 70 ? 'success' : 'info');
    
    // UI 전환
    studyArea.classList.add('hidden');
    progressSection.classList.add('hidden');
    resultArea.classList.remove('hidden');
    
    // 학습 기록 저장
    try {
        const studyRecord = {
            session_id: sessionId,
            total_questions: currentWords.length,
            correct_answers: correctAnswers,
            score: score,
            study_date: new Date().toISOString(),
            studied_words: currentWords.map(word => word.id)
        };
        
        await fetch('tables/study_records', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(studyRecord)
        });
        
    } catch (error) {
        console.error('학습 기록 저장 오류:', error);
        showNotification('점수 저장에 실패했습니다', 'error');
    }
}

// 학습 기록 보기
async function showStudyRecords() {
    try {
        const response = await fetch('tables/study_records?limit=10&sort=-study_date');
        const data = await response.json();
        
        const recordsContainer = document.getElementById('records-container');
        
        if (!data.data || data.data.length === 0) {
            recordsContainer.innerHTML = `
                <div class="text-center py-12">
                    <i class="fas fa-chart-line text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">학습 기록이 없습니다</p>
                    <p class="text-gray-400 text-sm">학습을 시작해보세요</p>
                </div>
            `;
        } else {
            recordsContainer.innerHTML = data.data.map(record => {
                const date = new Date(record.study_date);
                const dateStr = date.toLocaleDateString('ko-KR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
                
                return `
                    <div class="bg-gray-50 rounded-lg p-4 border border-gray-200">
                        <div class="flex justify-between items-center mb-2">
                            <div class="flex items-center space-x-3">
                                <div class="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 font-mono font-bold">
                                    ${record.score}%
                                </div>
                                <div>
                                    <div class="font-semibold text-gray-800">
                                        ${record.correct_answers}/${record.total_questions} 문제 정답
                                    </div>
                                    <div class="text-sm text-gray-500">${dateStr}</div>
                                </div>
                            </div>
                            <div class="text-right">
                                ${getScoreIcon(record.score)}
                            </div>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-indigo-500 h-2 rounded-full" style="width: ${record.score}%"></div>
                        </div>
                    </div>
                `;
            }).join('');
        }
        
        mainMenu.classList.add('hidden');
        studyRecordsView.classList.remove('hidden');
        studyArea.classList.add('hidden');
        resultArea.classList.add('hidden');
        progressSection.classList.add('hidden');
        
    } catch (error) {
        console.error('학습 기록 로딩 오류:', error);
        showNotification('학습 기록을 불러오는 중 오류가 발생했습니다', 'error');
    }
}

// 점수 아이콘 반환
function getScoreIcon(score) {
    if (score >= 90) {
        return '<i class="fas fa-trophy text-yellow-500 text-xl"></i>';
    } else if (score >= 80) {
        return '<i class="fas fa-medal text-orange-500 text-xl"></i>';
    } else if (score >= 70) {
        return '<i class="fas fa-star text-blue-500 text-xl"></i>';
    } else if (score >= 60) {
        return '<i class="fas fa-check-circle text-green-500 text-xl"></i>';
    } else {
        return '<i class="fas fa-book text-gray-500 text-xl"></i>';
    }
}

// 메뉴로 돌아가기
function backToMenu() {
    mainMenu.classList.remove('hidden');
    studyArea.classList.add('hidden');
    resultArea.classList.add('hidden');
    studyRecordsView.classList.add('hidden');
    progressSection.classList.add('hidden');
}

// 초기화
document.addEventListener('DOMContentLoaded', function() {
    console.log('Vocab - 단어 학습, 간단하게');
    
    // fade-out 애니메이션 추가
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeOut {
            from { opacity: 1; transform: translateY(0); }
            to { opacity: 0; transform: translateY(-10px); }
        }
    `;
    document.head.appendChild(style);
});