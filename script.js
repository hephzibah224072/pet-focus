// ============================================
// STATE MANAGEMENT
// ============================================
let state = {
    currentMode: 'home',
    happiness: 80,
    tasks: [],
    points: 0,
    studySessions: [],
    timerSeconds: 3600, // 1 hour
    timerRunning: false,
    timerInterval: null,
    lastFedDate: null,
    petAlive: true,
    foodInventory: {} // { 'treat': 0, 'kibble': 0, 'bone': 0 }
};

// ============================================
// CONSTANTS
// ============================================
const POINTS_PER_TASK = 10;
const POINTS_PER_SESSION = 20;
const HAPPINESS_GAIN_FROM_FEED = 10;
const HOURS_BEFORE_DECAY = 72; // 3 days
const HAPPINESS_DECAY_RATE = 1; // per hour
const STORAGE_TASKS_KEY = 'petfocus_tasks';
const STORAGE_POINTS_KEY = 'petfocus_points';
const STORAGE_SESSIONS_KEY = 'petfocus_sessions';
const STORAGE_LAST_FED_KEY = 'petfocus_lastFed';
const STORAGE_PET_ALIVE_KEY = 'petfocus_petAlive';
const STORAGE_INVENTORY_KEY = 'petfocus_inventory';

// Food items with prices
const FOOD_ITEMS = {
    kibble: { name: 'Kibble', emoji: '🥘', price: 5, happiness: 5 },
    treat: { name: 'Dog Treat', emoji: '🍪', price: 10, happiness: 15 },
    bone: { name: 'Bone', emoji: '🦴', price: 20, happiness: 25 }
};

// ============================================
// DOM ELEMENTS
// ============================================
const homeMode = document.getElementById('homeMode');
const tasksMode = document.getElementById('tasksMode');
const studyMode = document.getElementById('studyMode');
const deathMode = document.getElementById('deathMode');

const petEmoji = document.querySelector('.animated-penguin');
const pet = document.querySelector('.pet-display-area');
const happinessFill = document.getElementById('happinessFill');
const happinessValue = document.getElementById('happinessValue');

// Food store modal elements
const foodStoreToggle = document.getElementById('foodStoreToggle');
const closeStoreBtn = document.getElementById('closeStoreBtn');
const foodStoreModal = document.getElementById('foodStoreModal');

const tasksBtn = document.getElementById('tasksBtn');
const studyBtn = document.getElementById('studyBtn');
const feedPetBtn = document.getElementById('feedPetBtn');
const backFromTasksBtn = document.getElementById('backFromTasks');
const backFromStudyBtn = document.getElementById('backFromStudy');
const resurrectBtn = document.getElementById('resurrectBtn');

// Task mode DOM elements
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const pointsValue = document.getElementById('pointsValue');

// Study mode DOM elements
const timerDisplay = document.getElementById('timerDisplay');
const timerMessage = document.getElementById('timerMessage');
const startTimerBtn = document.getElementById('startTimerBtn');
const pauseTimerBtn = document.getElementById('pauseTimerBtn');
const resetTimerBtn = document.getElementById('resetTimerBtn');
const studyPointsValue = document.getElementById('studyPointsValue');

// Schedule DOM elements
const studyTopicInput = document.getElementById('studyTopicInput');
const studyDateInput = document.getElementById('studyDateInput');
const addScheduleBtn = document.getElementById('addScheduleBtn');
const scheduleList = document.getElementById('scheduleList');

// Food store DOM elements
const foodItems = document.getElementById('foodItems');
const inventoryItems = document.getElementById('inventoryItems');
const storePointsDisplay = document.getElementById('storePointsDisplay');

// ============================================
// MODE SWITCHING
// ============================================
function switchMode(modeName) {
    // Check if pet is alive before switching
    if (!state.petAlive && modeName !== 'death') {
        return; // Cannot switch modes if pet is dead
    }

    // Hide all modes
    homeMode.classList.remove('active');
    tasksMode.classList.remove('active');
    studyMode.classList.remove('active');
    deathMode.classList.remove('active');

    // Show active mode
    switch(modeName) {
        case 'home':
            homeMode.classList.add('active');
            checkPetHunger();
            break;
        case 'tasks':
            tasksMode.classList.add('active');
            renderTaskList();
            break;
        case 'study':
            studyMode.classList.add('active');
            renderScheduleList();
            updateStudyPointsDisplay();
            break;
        case 'death':
            deathMode.classList.add('active');
            break;
    }

    state.currentMode = modeName;
}

// ============================================
// PET INTERACTIONS (HOME MODE)
// ============================================
pet.addEventListener('click', () => {
    // Just a cute animation interaction - no feeding!
    petEmoji.style.animation = 'none';
    setTimeout(() => {
        petEmoji.style.animation = '';
    }, 10);
});

feedPetBtn.addEventListener('click', feedPetFromInventory);

function updateHappiness() {
    happinessFill.style.width = state.happiness + '%';
    happinessValue.textContent = state.happiness + '%';
    updatePetEmoji();
    savePetStateToStorage();
}

function updatePetEmoji() {
    const mood = determinePetExpression(state.happiness);
    updatePenguinEmotion(mood);
    
    // Apply mood-based filter to the SVG penguin
    if (!state.petAlive) {
        petEmoji.style.opacity = '0.3';
        petEmoji.style.filter = 'grayscale(100%) brightness(0.5)';
    }
}

function determinePetExpression(happiness) {
    if (!state.petAlive) {
        return 'dead';
    } else if (happiness >= 70) {
        return 'happy';
    } else if (happiness >= 30) {
        return 'neutral';
    } else {
        return 'sad';
    }
}

function updatePenguinEmotion(mood) {
    const penguinMouth = document.getElementById('penguinMouth');
    const penguinHeart = document.getElementById('penguinHeart');
    const penguinSvg = document.getElementById('penguinSvg');
    
    if (!penguinMouth || !penguinHeart || !penguinSvg) return;
    
    if (mood === 'happy') {
        penguinMouth.setAttribute('d', 'M 85 95 Q 100 105 115 95');
        penguinHeart.style.opacity = '1';
        penguinSvg.style.filter = 'drop-shadow(0 0 15px #FF6B9D)';
    } else if (mood === 'sad') {
        penguinMouth.setAttribute('d', 'M 85 105 Q 100 95 115 105');
        penguinHeart.style.opacity = '0';
        penguinSvg.style.filter = 'drop-shadow(0 0 5px #999)';
    } else {
        penguinMouth.setAttribute('d', 'M 85 100 Q 100 102 115 100');
        penguinHeart.style.opacity = '0';
        penguinSvg.style.filter = 'drop-shadow(0 0 8px #8B6F47)';
    }
}

// ============================================
// FOOD STORE MANAGEMENT
// ============================================

function buyFood(foodType) {
    const food = FOOD_ITEMS[foodType];
    
    if (!food) {
        alert('Invalid food type!');
        return;
    }

    if (state.points < food.price) {
        alert(`Not enough points! You need ${food.price} but have ${state.points}.`);
        return;
    }

    // Deduct points
    state.points -= food.price;
    
    // Add to inventory
    if (!state.foodInventory[foodType]) {
        state.foodInventory[foodType] = 0;
    }
    state.foodInventory[foodType]++;
    
    // Update displays
    updatePointsDisplay();
    updateStudyPointsDisplay();
    updateStoreDisplay();
    saveInventoryToStorage();
}

function feedPetFromInventory() {
    if (!state.petAlive) {
        alert('Your pet is no longer with us. Please revive them first.');
        return;
    }

    // Find available food in inventory
    let bestFood = null;
    let maxHappiness = 0;
    
    for (const [foodType, quantity] of Object.entries(state.foodInventory)) {
        if (quantity > 0 && FOOD_ITEMS[foodType].happiness > maxHappiness) {
            bestFood = foodType;
            maxHappiness = FOOD_ITEMS[foodType].happiness;
        }
    }

    if (!bestFood) {
        alert('You have no food! Buy some from the food store first.');
        return;
    }

    // Use the food
    const food = FOOD_ITEMS[bestFood];
    state.foodInventory[bestFood]--;
    
    // Increase happiness
    state.happiness = Math.min(state.happiness + food.happiness, 100);
    
    // Update last fed date
    state.lastFedDate = new Date().getTime();
    
    // Update displays
    updateHappiness();
    updateStoreDisplay();
    savePetStateToStorage();
    saveInventoryToStorage();
}

function renderFoodStore() {
    foodItems.innerHTML = '';
    
    Object.entries(FOOD_ITEMS).forEach(([key, food]) => {
        const foodElement = document.createElement('div');
        foodElement.className = 'food-item';
        foodElement.innerHTML = `
            <div class="food-item-content">
                <span class="food-emoji">${food.emoji}</span>
                <div class="food-info">
                    <p class="food-name">${food.name}</p>
                    <p class="food-happiness">❤️ +${food.happiness} happiness</p>
                </div>
            </div>
            <button class="btn-buy" data-food="${key}">💰 ${food.price}</button>
        `;
        
        const buyBtn = foodElement.querySelector('.btn-buy');
        buyBtn.addEventListener('click', () => buyFood(key));
        
        foodItems.appendChild(foodElement);
    });
}

function renderInventory() {
    const hasFood = Object.values(state.foodInventory).some(qty => qty > 0);
    
    if (!hasFood) {
        inventoryItems.innerHTML = '<p style="color: #999; text-align: center; padding: 10px;">No food yet. Buy some!</p>';
        return;
    }
    
    inventoryItems.innerHTML = '';
    
    Object.entries(state.foodInventory).forEach(([foodType, quantity]) => {
        if (quantity > 0) {
            const food = FOOD_ITEMS[foodType];
            const invItem = document.createElement('div');
            invItem.className = 'inventory-item';
            invItem.innerHTML = `
                <span class="inv-emoji">${food.emoji}</span>
                <span class="inv-name">${food.name}</span>
                <span class="inv-qty">x${quantity}</span>
            `;
            inventoryItems.appendChild(invItem);
        }
    });
}

function updateStoreDisplay() {
    storePointsDisplay.textContent = state.points;
    renderFoodStore();
    renderInventory();
}

function feedPet() {
    // Dummy function for backward compatibility
    feedPetFromInventory();
}

function checkPetHunger() {
    if (!state.petAlive || !state.lastFedDate) {
        return;
    }

    const currentTime = new Date().getTime();
    const timeSinceLastFed = currentTime - state.lastFedDate;
    const hoursSinceLastFed = timeSinceLastFed / (1000 * 60 * 60);

    // If more than 3 days have passed, decrease happiness
    if (hoursSinceLastFed > HOURS_BEFORE_DECAY) {
        const hoursOverLimit = hoursSinceLastFed - HOURS_BEFORE_DECAY;
        const happinessDecay = Math.floor(hoursOverLimit * HAPPINESS_DECAY_RATE);
        
        state.happiness = Math.max(0, state.happiness - happinessDecay);
        
        if (state.happiness <= 0) {
            killPet();
        } else {
            updateHappiness();
        }
    }
}

function killPet() {
    state.petAlive = false;
    state.happiness = 0;
    updatePetEmoji();
    savePetStateToStorage();
    switchMode('death');
}

function resurrectPet() {
    state.petAlive = true;
    state.happiness = 80;
    state.lastFedDate = new Date().getTime();
    updatePetEmoji();
    updateHappiness();
    savePetStateToStorage();
    switchMode('home');
}

resurrectBtn.addEventListener('click', resurrectPet);

// Food store modal events
foodStoreToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    foodStoreModal.classList.toggle('active');
});

closeStoreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    foodStoreModal.classList.remove('active');
});

// Close food store when clicking outside (but not on the button)
foodStoreModal.addEventListener('click', (e) => {
    e.stopPropagation();
});

document.addEventListener('click', (e) => {
    if (!foodStoreModal.contains(e.target) && !foodStoreToggle.contains(e.target)) {
        foodStoreModal.classList.remove('active');
    }
});

// ============================================
// BUTTON EVENTS
// ============================================
tasksBtn.addEventListener('click', () => {
    switchMode('tasks');
});

studyBtn.addEventListener('click', () => {
    switchMode('study');
});

backFromTasksBtn.addEventListener('click', () => {
    switchMode('home');
});

backFromStudyBtn.addEventListener('click', () => {
    switchMode('home');
});

// Timer button events
startTimerBtn.addEventListener('click', startTimer);
pauseTimerBtn.addEventListener('click', pauseTimer);
resetTimerBtn.addEventListener('click', resetTimer);

// Schedule button events
addScheduleBtn.addEventListener('click', addSchedule);
studyTopicInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        addSchedule();
    }
});

// ============================================
// TIMER MANAGEMENT
// ============================================
function updateTimerDisplay() {
    const minutes = Math.floor(state.timerSeconds / 60);
    const seconds = state.timerSeconds % 60;
    timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function startTimer() {
    if (state.timerRunning) return;
    
    state.timerRunning = true;
    timerMessage.textContent = '';
    
    state.timerInterval = setInterval(() => {
        state.timerSeconds--;
        updateTimerDisplay();
        
        // Timer completed
        if (state.timerSeconds <= 0) {
            completeTimer();
        }
    }, 1000);
}

function pauseTimer() {
    if (!state.timerRunning) return;
    
    state.timerRunning = false;
    clearInterval(state.timerInterval);
}

function resetTimer() {
    state.timerRunning = false;
    clearInterval(state.timerInterval);
    state.timerSeconds = 3600;
    timerMessage.textContent = '';
    updateTimerDisplay();
}

function completeTimer() {
    state.timerRunning = false;
    clearInterval(state.timerInterval);
    state.timerSeconds = 3600;
    
    // Award points
    state.points += POINTS_PER_SESSION;
    savePointsToStorage();
    updatePointsDisplay();
    
    // Show congratulatory message
    timerMessage.textContent = '🎉 Congratulations! You earned 20 points!';
    
    // Reset timer display
    updateTimerDisplay();
}

function updateStudyPointsDisplay() {
    studyPointsValue.textContent = state.points;
}

// ============================================
// STUDY SCHEDULE MANAGEMENT
// ============================================
function addSchedule() {
    const topic = studyTopicInput.value.trim();
    const date = studyDateInput.value;
    
    if (!topic || !date) {
        alert('Please enter both topic and date!');
        return;
    }
    
    const session = {
        id: Date.now(),
        topic: topic,
        date: date
    };
    
    state.studySessions.push(session);
    saveSessionsToStorage();
    renderScheduleList();
    studyTopicInput.value = '';
    studyDateInput.value = '';
    studyTopicInput.focus();
}

function deleteSchedule(sessionId) {
    state.studySessions = state.studySessions.filter(session => session.id !== sessionId);
    saveSessionsToStorage();
    renderScheduleList();
}

function renderScheduleList() {
    scheduleList.innerHTML = '';
    
    if (state.studySessions.length === 0) {
        scheduleList.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No scheduled sessions yet.</p>';
        return;
    }
    
    // Sort sessions by date
    const sortedSessions = [...state.studySessions].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    sortedSessions.forEach(session => {
        const sessionElement = document.createElement('div');
        sessionElement.className = 'schedule-item';
        
        const dateObj = new Date(session.date);
        const formattedDate = dateObj.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
        
        sessionElement.innerHTML = `
            <div class="schedule-item-content">
                <div class="schedule-item-topic">📚 ${session.topic}</div>
                <div class="schedule-item-date">📅 ${formattedDate}</div>
            </div>
            <button class="schedule-delete-btn" data-session-id="${session.id}">Delete</button>
        `;
        
        const deleteBtn = sessionElement.querySelector('.schedule-delete-btn');
        deleteBtn.addEventListener('click', () => deleteSchedule(session.id));
        
        scheduleList.appendChild(sessionElement);
    });
}

// ============================================
// TASK MANAGEMENT
// ============================================

// Add task
addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        addTask();
    }
});

function addTask() {
    const taskText = taskInput.value.trim();
    
    if (!taskText) {
        alert('Please enter a task!');
        return;
    }
    
    const task = {
        id: Date.now(),
        text: taskText,
        completed: false
    };
    
    state.tasks.push(task);
    saveTasksToStorage();
    renderTaskList();
    taskInput.value = '';
    taskInput.focus();
}

function deleteTask(taskId) {
    state.tasks = state.tasks.filter(task => task.id !== taskId);
    saveTasksToStorage();
    renderTaskList();
}

function toggleTaskComplete(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        
        // Award points when completing a task
        if (task.completed) {
            state.points += POINTS_PER_TASK;
            savePointsToStorage();
            updatePointsDisplay();
        }
        
        saveTasksToStorage();
        renderTaskList();
    }
}

function renderTaskList() {
    taskList.innerHTML = '';
    
    if (state.tasks.length === 0) {
        taskList.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No tasks yet. Add one to get started!</p>';
        return;
    }
    
    state.tasks.forEach(task => {
        const taskElement = document.createElement('div');
        taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
        
        taskElement.innerHTML = `
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                data-task-id="${task.id}"
            >
            <div class="task-text">
                <label class="task-label" data-task-id="${task.id}">
                    ${task.text}
                </label>
            </div>
            <button class="task-delete-btn" data-task-id="${task.id}">Delete</button>
        `;
        
        // Add event listeners
        const checkbox = taskElement.querySelector('.task-checkbox');
        const deleteBtn = taskElement.querySelector('.task-delete-btn');
        const label = taskElement.querySelector('.task-label');
        
        checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
        label.addEventListener('click', () => {
            checkbox.click();
        });
        
        taskList.appendChild(taskElement);
    });
}

// ============================================
// POINTS MANAGEMENT
// ============================================
function updatePointsDisplay() {
    pointsValue.textContent = state.points;
    studyPointsValue.textContent = state.points;
    storePointsDisplay.textContent = state.points;
}

// ============================================
// LOCAL STORAGE
// ============================================
function saveTasksToStorage() {
    localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(state.tasks));
}

function loadTasksFromStorage() {
    const stored = localStorage.getItem(STORAGE_TASKS_KEY);
    if (stored) {
        state.tasks = JSON.parse(stored);
    }
}

function savePointsToStorage() {
    localStorage.setItem(STORAGE_POINTS_KEY, JSON.stringify(state.points));
}

function loadPointsFromStorage() {
    const stored = localStorage.getItem(STORAGE_POINTS_KEY);
    if (stored) {
        state.points = JSON.parse(stored);
    }
}

function saveSessionsToStorage() {
    localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(state.studySessions));
}

function loadSessionsFromStorage() {
    const stored = localStorage.getItem(STORAGE_SESSIONS_KEY);
    if (stored) {
        state.studySessions = JSON.parse(stored);
    }
}

function savePetStateToStorage() {
    localStorage.setItem(STORAGE_LAST_FED_KEY, JSON.stringify(state.lastFedDate));
    localStorage.setItem(STORAGE_PET_ALIVE_KEY, JSON.stringify(state.petAlive));
}

function loadPetStateFromStorage() {
    const lastFed = localStorage.getItem(STORAGE_LAST_FED_KEY);
    const petAlive = localStorage.getItem(STORAGE_PET_ALIVE_KEY);
    
    if (lastFed) {
        state.lastFedDate = JSON.parse(lastFed);
    }
    if (petAlive !== null) {
        state.petAlive = JSON.parse(petAlive);
    }
}

function saveInventoryToStorage() {
    localStorage.setItem(STORAGE_INVENTORY_KEY, JSON.stringify(state.foodInventory));
}

function loadInventoryFromStorage() {
    const stored = localStorage.getItem(STORAGE_INVENTORY_KEY);
    if (stored) {
        state.foodInventory = JSON.parse(stored);
    } else {
        // Initialize empty inventory
        state.foodInventory = {
            kibble: 0,
            treat: 0,
            bone: 0
        };
    }
}

// ============================================
// INITIALIZATION
// ============================================
function initialize() {
    loadTasksFromStorage();
    loadPointsFromStorage();
    loadSessionsFromStorage();
    loadPetStateFromStorage();
    loadInventoryFromStorage();
    
    updateHappiness();
    updatePointsDisplay();
    updateStudyPointsDisplay();
    updateTimerDisplay();
    updatePetEmoji();
    updateStoreDisplay();
    renderTaskList();
    renderScheduleList();
    
    // Check pet hunger status
    checkPetHunger();
    
    // If pet is dead, show death screen
    if (!state.petAlive) {
        switchMode('death');
    }
    
    // Set current date as default in date picker
    const today = new Date().toISOString().split('T')[0];
    studyDateInput.value = today;
}

initialize();
