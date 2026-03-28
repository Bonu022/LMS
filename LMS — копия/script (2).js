// DOM Elements
const body = document.querySelector('body'),
      sidebar = document.querySelector('.sidebar'),
      toggle = document.querySelector('.sidebar-toggle-btn'),
      searchBtn = document.querySelector('.search-box'),
      modeSwitch = document.querySelector('.toggle-switch'),
      modeText = document.querySelector('.mode-text');

// State
let students = JSON.parse(localStorage.getItem('students')) || [];
let attendanceRecords = JSON.parse(localStorage.getItem('attendance')) || {};
let activities = JSON.parse(localStorage.getItem('activities')) || [];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    // Check dark mode preference
    if(localStorage.getItem('darkMode') === 'enabled') {
        body.classList.add('dark');
        modeText.innerText = "Light mode";
    }

    // Set today's date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('attendance-date').value = today;
    updateDisplayDate();

    // Setup Event Listeners
    setupNavigation();
    setupToggleFeatures();
    
    // Setup Forms & Actions
    document.getElementById('add-student-form').addEventListener('submit', handleAddStudent);
    document.getElementById('save-attendance-btn').addEventListener('click', saveAttendance);
    document.getElementById('attendance-date').addEventListener('change', renderAttendanceList);
    document.getElementById('attendance-group-filter').addEventListener('change', renderAttendanceList);
    
    // Initial Renders
    updateGroupFilters();
    renderStudentsList();
    renderAttendanceList();
    renderDashboard();
    renderActivities();
});

// Navigation Logic
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-links li');
    const sections = document.querySelectorAll('.view-section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            // Remove active from all
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));

            // Add active to clicked
            link.classList.add('active');
            const targetId = link.querySelector('a').id.replace('nav-', 'view-');
            document.getElementById(targetId).classList.add('active');

            // Refresh specific view requirements
            if(targetId === 'view-dashboard') renderDashboard();
            if(targetId === 'view-attendance') renderAttendanceList();
        });
    });
}

// UI Toggles
function setupToggleFeatures() {
    // Sidebar Toggle
    document.querySelector('.sidebar-toggle').addEventListener('click', () => {
        sidebar.classList.toggle('close');
    });

    // Dark Mode Toggle
    modeSwitch.addEventListener('click', () => {
        body.classList.toggle('dark');
        
        if(body.classList.contains('dark')){
            modeText.innerText = "Light mode";
            localStorage.setItem('darkMode', 'enabled');
        } else {
            modeText.innerText = "Dark mode";
            localStorage.setItem('darkMode', 'disabled');
        }
    });
}

// Data Management: Students
function handleAddStudent(e) {
    e.preventDefault();
    const nameInput = document.getElementById('student-name');
    const groupInput = document.getElementById('student-group');
    
    const newStudent = {
        id: Date.now().toString(),
        name: nameInput.value.trim(),
        group: groupInput.value.trim(),
        joinedAt: new Date().toISOString()
    };

    students.push(newStudent);
    saveData('students', students);
    
    logActivity('user', `Yangi talaba qo'shildi: ${newStudent.name}`);
    
    nameInput.value = '';
    groupInput.value = '';
    
    showToast('Talaba muvaffaqiyatli qo\'shildi!', 'success');
    
    updateGroupFilters();
    renderStudentsList();
    renderDashboard();
}

function deleteStudent(id) {
    if(confirm('Ushbu talabani o\'chirishni xohlaysizmi?')) {
        const student = students.find(s => s.id === id);
        students = students.filter(s => s.id !== id);
        saveData('students', students);
        logActivity('user-minus', `Talaba o'chirildi: ${student ? student.name : 'Noma\'lum'}`);
        renderStudentsList();
        renderDashboard();
        updateGroupFilters();
        showToast('Talaba o\'chirildi', 'success');
    }
}

function renderStudentsList() {
    const tbody = document.getElementById('students-table-body');
    tbody.innerHTML = '';

    if (students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="empty-state">Hozircha talabalar yo'q. Ekranning yuqori qismidan qo'shishingiz mumkin.</td></tr>`;
        return;
    }

    students.forEach((student, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${index + 1}</td>
            <td><strong>${student.name}</strong></td>
            <td><span class="status-badge badge-present">${student.group}</span></td>
            <td>
                <button class="btn btn-danger btn-sm" onclick="deleteStudent('${student.id}')">
                    <i class="uil uil-trash-alt"></i> O'chirish
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Data Management: Attendance
function renderAttendanceList() {
    const date = document.getElementById('attendance-date').value;
    const filterGroup = document.getElementById('attendance-group-filter').value;
    const tbody = document.getElementById('attendance-table-body');
    tbody.innerHTML = '';

    let filteredStudents = students;
    if (filterGroup !== 'all') {
        filteredStudents = students.filter(s => s.group === filterGroup);
    }

    if (filteredStudents.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="empty-state">Ushbu guruh yoki sanada talabalar topilmadi.</td></tr>`;
        return;
    }

    // Get existing records for this date
    const todayRecords = attendanceRecords[date] || {};

    filteredStudents.forEach(student => {
        const status = todayRecords[student.id] || 'present'; // default to present
        
        const tr = document.createElement('tr');
        tr.setAttribute('data-student-id', student.id);
        
        tr.innerHTML = `
            <td><strong>${student.name}</strong></td>
            <td>${student.group}</td>
            <td>
                <div class="attendance-radios">
                    <label class="radio-group">
                        <input type="radio" name="status-${student.id}" value="present" ${status === 'present' ? 'checked' : ''}>
                        <div class="radio-mark present"></div>
                        Kelgan
                    </label>
                    <label class="radio-group">
                        <input type="radio" name="status-${student.id}" value="absent" ${status === 'absent' ? 'checked' : ''}>
                        <div class="radio-mark absent"></div>
                        Kelmagan
                    </label>
                    <label class="radio-group">
                        <input type="radio" name="status-${student.id}" value="late" ${status === 'late' ? 'checked' : ''}>
                        <div class="radio-mark late"></div>
                        Kechikkan
                    </label>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function saveAttendance() {
    const date = document.getElementById('attendance-date').value;
    if (!date) {
        showToast('Iltimos, sanani tanlang', 'error');
        return;
    }

    const tbody = document.getElementById('attendance-table-body');
    const rows = tbody.querySelectorAll('tr[data-student-id]');
    
    if (rows.length === 0) return;

    if (!attendanceRecords[date]) {
        attendanceRecords[date] = {};
    }

    rows.forEach(row => {
        const studentId = row.getAttribute('data-student-id');
        const selectedRadio = row.querySelector(`input[name="status-${studentId}"]:checked`);
        if (selectedRadio) {
            attendanceRecords[date][studentId] = selectedRadio.value;
        }
    });

    saveData('attendance', attendanceRecords);
    logActivity('file-check-alt', `${date} sanasidagi davomat saqlandi`);
    showToast('Davomat muvaffaqiyatli saqlandi!', 'success');
    renderDashboard();
}

// Dashboard 
function renderDashboard() {
    const date = new Date().toISOString().split('T')[0]; // Today
    const todayRecords = attendanceRecords[date] || {};
    
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;

    students.forEach(student => {
        const status = todayRecords[student.id];
        if (status === 'present') presentCount++;
        else if (status === 'absent') absentCount++;
        else if (status === 'late') lateCount++;
        // If undefined, we don't count it towards today's explicitly marked stats yet
        // OR we can assume present. Let's assume un-marked are not counted.
    });

    // Update Widgets
    animateValue('dash-total', document.getElementById('dash-total').innerText, students.length, 1000);
    animateValue('dash-present', document.getElementById('dash-present').innerText, presentCount + lateCount, 1000); // Late is counted as present physically
    animateValue('dash-absent', document.getElementById('dash-absent').innerText, absentCount, 1000);
}

// Utilities
function updateGroupFilters() {
    const groups = [...new Set(students.map(s => s.group))];
    const select = document.getElementById('attendance-group-filter');
    select.innerHTML = '<option value="all">Barchasi</option>';
    
    groups.forEach(group => {
        const option = document.createElement('option');
        option.value = group;
        option.textContent = group;
        select.appendChild(option);
    });
}

function updateDisplayDate() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('display-date').innerText = new Date().toLocaleDateString('uz-UZ', options);
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function logActivity(icon, text) {
    activities.unshift({
        icon,
        text,
        time: new Date().toLocaleTimeString('uz-UZ', {hour: '2-digit', minute:'2-digit'})
    });
    
    if (activities.length > 5) activities.pop(); // Keep last 5
    saveData('activities', activities);
    renderActivities();
}

function renderActivities() {
    const container = document.getElementById('recent-activity-list');
    container.innerHTML = '';
    
    if (activities.length === 0) {
        container.classList.add('empty-state');
        container.innerText = "Hozircha ma'lumot yo'q";
        return;
    }
    
    container.classList.remove('empty-state');
    activities.forEach(act => {
        const div = document.createElement('div');
        div.className = 'activity-item';
        div.innerHTML = `
            <div class="activity-icon"><i class="uil uil-${act.icon}"></i></div>
            <div class="activity-details">
                <div class="activity-title">${act.text}</div>
                <div class="activity-time">${act.time}</div>
            </div>
        `;
        container.appendChild(div);
    });
}

function animateValue(id, start, end, duration) {
    const obj = document.getElementById(id);
    start = parseInt(start) || 0;
    end = parseInt(end) || 0;
    if (start === end) {
        obj.innerHTML = end;
        return;
    }
    const range = end - start;
    let current = start;
    const increment = end > start ? 1 : -1;
    const stepTime = Math.abs(Math.floor(duration / range));
    const timer = setInterval(() => {
        current += increment;
        obj.innerHTML = current;
        if (current === end) {
            clearInterval(timer);
        }
    }, stepTime);
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'check-circle' : 'exclamation-circle';
    
    toast.innerHTML = `
        <i class="uil uil-${icon}"></i>
        <div class="toast-body">${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Trigger reflow to enable transition
    setTimeout(() => toast.classList.add('show'), 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
