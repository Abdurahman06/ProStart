// scripts/mentors.js

/**
 * Рендерит список менторов.
 * @param {Array<Object>} [mentorsToRender] - Менторы для рендера.
 */
function renderMentors(mentorsToRender) {
    const mentorsListElement = document.getElementById('mentorsList');
    if (!mentorsListElement) return;

    const allUsers = getDBData(DB_KEYS.USERS) || [];
    const allMentors = allUsers.filter(u => u.role === 'mentor');
    const mentors = mentorsToRender || allMentors;

    mentorsListElement.innerHTML = ''; // Очистка списка

    if (mentors.length === 0) {
        mentorsListElement.innerHTML = `<p style="color: var(--color-subtle-text); padding: 20px;">
            Менторы по заданному критерию не найдены.
        </p>`;
        return;
    }

    mentors.forEach(mentor => {
        const cardHTML = `
            <div class="mentor-card card">
                <div class="mentor-card__header">
                    <div class="mentor-card__avatar">
                        <img class="mentor-avatar_img" src="./assets/images/free-icon-girl-201634.png" alt="Аватар ментора">
                    </div>
                    <div>
                        <h3 class="mentor-card__name">${mentor.name}</h3>
                        <p class="mentor-card__role">Ментор</p>
                    </div>
                </div>
                <div class="mentor-card__expertise-tag">
                    ${mentor.expertise || 'Общая экспертиза'}
                </div>
                <p class="mentor-card__description">
                    Опытный специалист в области ${mentor.expertise || 'разработки и дизайна'}, готов помочь вам с реальными проектами.
                </p>
                <div class="mentor-card__actions">
                    <button class="button button--primary" onclick="startMentorChat(${mentor.id})">
                        Написать
                    </button>
                    <button class="button button--secondary" onclick="viewMentorProfile(${mentor.id})">
                        Посмотреть профиль
                    </button>
                </div>
            </div>
        `;
        mentorsListElement.innerHTML += cardHTML;
    });
}

/**
 * Фильтрует менторов по экспертизе.
 */
function filterMentors() {
    const search = document.getElementById('mentorSearch').value.toLowerCase();
    const expertise = document.getElementById('expertiseFilter').value;

    const allUsers = getDBData(DB_KEYS.USERS) || [];
    const allMentors = allUsers.filter(u => u.role === 'mentor');

    const filteredMentors = allMentors.filter(mentor => {
        const matchesSearch = mentor.name.toLowerCase().includes(search) ||
            (mentor.expertise && mentor.expertise.toLowerCase().includes(search));
        const matchesExpertise = expertise ? mentor.expertise === expertise : true;

        return matchesSearch && matchesExpertise;
    });

    renderMentors(filteredMentors);
}

/**
 * Запуск чата с ментором. Для прототипа, просто перенаправляем.
 * @param {number} mentorId
 */
function startMentorChat(mentorId) {
    if (!isAuthenticated()) {
        alert('Для начала чата необходимо авторизоваться.');
        window.location.href = './log-in.html';
        return;
    }

    localStorage.setItem('prostartCurrentChatMentor', mentorId);
    window.location.href = './messenger.html';
}

/**
 * Отображает профиль ментора в модальном окне.
 * @param {number} mentorId
 */
function viewMentorProfile(mentorId) {
    const users = getDBData(DB_KEYS.USERS) || [];
    const mentor = users.find(u => u.id === mentorId && u.role === 'mentor');

    if (!mentor) {
        alert('Ментор не найден.');
        return;
    }

    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.5); display: flex;
        align-items: center; justify-content: center; z-index: 1000; padding: 20px;
    `;
    modal.innerHTML = `
        <div class="card" style="max-width: 480px; width: 100%; padding: 30px; position: relative;">
            <button onclick="this.closest('div[style*=&quot;position: fixed&quot;]').remove()"
                    style="position: absolute; top: 15px; right: 15px; background: none; border: none;
                           font-size: 1.5rem; cursor: pointer; color: var(--color-subtle-text);">
                &times;
            </button>
            <div style="display: flex; align-items: center; gap: 20px; margin-bottom: 20px;">
                <img src="./assets/images/free-icon-girl-201634.png" alt="Аватар" style="width: 70px; height: 70px; border-radius: 50%; background: #E6FFFA; padding: 8px;">
                <div>
                    <h2 style="font-size: 1.4rem; font-weight: 700;">${mentor.name}</h2>
                    <p style="color: var(--color-subtle-text);">Ментор</p>
                </div>
            </div>
            <div style="background: #FEEBCF; color: #D69E2E; padding: 6px 14px; border-radius: 8px; font-weight: 600; display: inline-block; margin-bottom: 15px;">
                ${mentor.expertise || 'Общая экспертиза'}
            </div>
            <p style="color: var(--color-subtle-text); margin-bottom: 20px;">
                Опытный специалист в области ${mentor.expertise || 'разработки и дизайна'}, готов помочь с реальными проектами.
            </p>
            <button class="button button--primary" style="width: 100%;" onclick="startMentorChat(${mentor.id}); this.closest('div[style*=&quot;position: fixed&quot;]').remove()">
                Написать ментору
            </button>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
}


// Запускаем рендеринг при загрузке страницы (без обязательной авторизации)
window.addEventListener('load', () => {
    renderMentors();
    // Добавляем обработчики фильтров
    document.getElementById('mentorSearch')?.addEventListener('input', filterMentors);
    document.getElementById('expertiseFilter')?.addEventListener('change', filterMentors);
});

window.startMentorChat = startMentorChat;
window.viewMentorProfile = viewMentorProfile;