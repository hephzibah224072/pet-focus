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

