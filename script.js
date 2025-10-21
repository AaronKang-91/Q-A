// 데이터 구조
let questions = [];
let currentQuestionId = null;

// DOM 요소
const toggleFormBtn = document.getElementById('toggleFormBtn');
const questionForm = document.getElementById('questionForm');
const submitQuestionBtn = document.getElementById('submitQuestion');
const cancelQuestionBtn = document.getElementById('cancelQuestion');
const questionsList = document.getElementById('questionsList');
const questionCount = document.getElementById('questionCount');
const searchInput = document.getElementById('searchInput');
const filterButtons = document.querySelectorAll('.filter-btn');
const modal = document.getElementById('questionModal');
const closeModalBtn = document.getElementById('closeModal');
const submitAnswerBtn = document.getElementById('submitAnswer');
const deleteQuestionBtn = document.getElementById('deleteQuestion');

// 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadQuestions();
    renderQuestions();
    attachEventListeners();
});

// 이벤트 리스너 등록
function attachEventListeners() {
    toggleFormBtn.addEventListener('click', toggleForm);
    submitQuestionBtn.addEventListener('click', submitQuestion);
    cancelQuestionBtn.addEventListener('click', () => {
        questionForm.classList.add('hidden');
        clearQuestionForm();
    });
    
    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
    
    submitAnswerBtn.addEventListener('click', submitAnswer);
    deleteQuestionBtn.addEventListener('click', deleteQuestion);
    
    searchInput.addEventListener('input', filterQuestions);
    
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterQuestions();
        });
    });
}

// 질문 작성 폼 토글
function toggleForm() {
    questionForm.classList.toggle('hidden');
    if (!questionForm.classList.contains('hidden')) {
        document.getElementById('questionTitle').focus();
    }
}

// 로컬 스토리지에서 질문 불러오기
function loadQuestions() {
    const stored = localStorage.getItem('qna_questions');
    if (stored) {
        questions = JSON.parse(stored);
    } else {
        // 샘플 데이터
        questions = [
            {
                id: Date.now(),
                title: '환영합니다! 첫 질문을 작성해보세요',
                author: '관리자',
                content: 'Q&A 게시판에 오신 것을 환영합니다.\n\n좌측 상단의 "새 질문 작성" 버튼을 클릭하여 질문을 작성할 수 있습니다.\n질문을 클릭하면 상세 내용과 답변을 확인할 수 있습니다.\n\n자유롭게 질문하고 답변해주세요!',
                date: new Date().toISOString(),
                answers: [
                    {
                        id: Date.now() + 1,
                        author: '사용자',
                        content: '답변은 이렇게 작성할 수 있습니다!',
                        date: new Date().toISOString()
                    }
                ]
            }
        ];
        saveQuestions();
    }
}

// 로컬 스토리지에 질문 저장
function saveQuestions() {
    localStorage.setItem('qna_questions', JSON.stringify(questions));
}

// 질문 목록 렌더링
function renderQuestions(filteredQuestions = null) {
    const questionsToRender = filteredQuestions || questions;
    
    questionCount.textContent = `${questionsToRender.length}개의 질문`;
    
    if (questionsToRender.length === 0) {
        questionsList.innerHTML = `
            <div class="empty-state">
                <h3>😊 질문이 없습니다</h3>
                <p>첫 질문을 작성해보세요!</p>
            </div>
        `;
        return;
    }
    
    questionsList.innerHTML = questionsToRender.map(q => {
        const isAnswered = q.answers && q.answers.length > 0;
        const preview = q.content.length > 100 ? q.content.substring(0, 100) + '...' : q.content;
        const date = new Date(q.date).toLocaleString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="question-item" onclick="openQuestion(${q.id})">
                <div class="question-item-header">
                    <h3>${escapeHtml(q.title)}</h3>
                    <span class="status-badge ${isAnswered ? 'answered' : 'unanswered'}">
                        ${isAnswered ? '✓ 답변완료' : '답변대기'}
                    </span>
                </div>
                <div class="question-item-meta">
                    <span>작성자: ${escapeHtml(q.author)}</span>
                    <span>${date}</span>
                    <span>답변: ${q.answers ? q.answers.length : 0}개</span>
                </div>
                <div class="question-preview">${escapeHtml(preview)}</div>
            </div>
        `;
    }).join('');
}

// 질문 작성 폼 제출
function submitQuestion() {
    const title = document.getElementById('questionTitle').value.trim();
    const author = document.getElementById('questionAuthor').value.trim();
    const content = document.getElementById('questionContent').value.trim();
    
    if (!title || !author || !content) {
        alert('모든 필드를 입력해주세요.');
        return;
    }
    
    const newQuestion = {
        id: Date.now(),
        title,
        author,
        content,
        date: new Date().toISOString(),
        answers: []
    };
    
    questions.unshift(newQuestion);
    saveQuestions();
    renderQuestions();
    
    questionForm.classList.add('hidden');
    clearQuestionForm();
    
    // 성공 메시지
    showNotification('질문이 등록되었습니다!');
}

// 질문 작성 폼 초기화
function clearQuestionForm() {
    document.getElementById('questionTitle').value = '';
    document.getElementById('questionAuthor').value = '';
    document.getElementById('questionContent').value = '';
}

// 질문 상세 보기
function openQuestion(questionId) {
    const question = questions.find(q => q.id === questionId);
    if (!question) return;
    
    currentQuestionId = questionId;
    
    const date = new Date(question.date).toLocaleString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    document.getElementById('modalTitle').textContent = question.title;
    document.getElementById('modalAuthor').textContent = question.author;
    document.getElementById('modalDate').textContent = date;
    document.getElementById('modalContent').textContent = question.content;
    
    renderAnswers(question.answers);
    
    modal.classList.remove('hidden');
}

// 답변 목록 렌더링
function renderAnswers(answers) {
    const answersList = document.getElementById('answersList');
    const answerCountBadge = document.getElementById('answerCount');
    
    answerCountBadge.textContent = answers.length;
    
    if (answers.length === 0) {
        answersList.innerHTML = '<p style="color: #6b7280; text-align: center; padding: 20px;">아직 답변이 없습니다. 첫 답변을 작성해보세요!</p>';
        return;
    }
    
    answersList.innerHTML = answers.map(answer => {
        const date = new Date(answer.date).toLocaleString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        return `
            <div class="answer-item">
                <div class="answer-meta">
                    <span><strong>${escapeHtml(answer.author)}</strong></span>
                    <span>${date}</span>
                </div>
                <div class="answer-content">${escapeHtml(answer.content)}</div>
            </div>
        `;
    }).join('');
}

// 답변 작성
function submitAnswer() {
    const author = document.getElementById('answerAuthor').value.trim();
    const content = document.getElementById('answerContent').value.trim();
    
    if (!author || !content) {
        alert('작성자와 답변 내용을 모두 입력해주세요.');
        return;
    }
    
    const question = questions.find(q => q.id === currentQuestionId);
    if (!question) return;
    
    const newAnswer = {
        id: Date.now(),
        author,
        content,
        date: new Date().toISOString()
    };
    
    question.answers.push(newAnswer);
    saveQuestions();
    renderAnswers(question.answers);
    renderQuestions();
    
    document.getElementById('answerAuthor').value = '';
    document.getElementById('answerContent').value = '';
    
    showNotification('답변이 등록되었습니다!');
}

// 질문 삭제
function deleteQuestion() {
    if (!confirm('정말로 이 질문을 삭제하시겠습니까?')) {
        return;
    }
    
    questions = questions.filter(q => q.id !== currentQuestionId);
    saveQuestions();
    renderQuestions();
    closeModal();
    
    showNotification('질문이 삭제되었습니다.');
}

// 모달 닫기
function closeModal() {
    modal.classList.add('hidden');
    currentQuestionId = null;
    document.getElementById('answerAuthor').value = '';
    document.getElementById('answerContent').value = '';
}

// 검색 및 필터링
function filterQuestions() {
    const searchTerm = searchInput.value.toLowerCase();
    const activeFilter = document.querySelector('.filter-btn.active').dataset.filter;
    
    let filtered = questions;
    
    // 검색어 필터링
    if (searchTerm) {
        filtered = filtered.filter(q => 
            q.title.toLowerCase().includes(searchTerm) ||
            q.content.toLowerCase().includes(searchTerm) ||
            q.author.toLowerCase().includes(searchTerm)
        );
    }
    
    // 답변 상태 필터링
    if (activeFilter === 'answered') {
        filtered = filtered.filter(q => q.answers && q.answers.length > 0);
    } else if (activeFilter === 'unanswered') {
        filtered = filtered.filter(q => !q.answers || q.answers.length === 0);
    }
    
    renderQuestions(filtered);
}

// 알림 표시
function showNotification(message) {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 10000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// HTML 이스케이프 (XSS 방지)
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// CSS 애니메이션 추가
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

