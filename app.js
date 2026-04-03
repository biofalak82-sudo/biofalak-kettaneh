/* 
   app.js
   BioFalak Advanced Classroom Integrity System (V3)
*/

// --- Security & Anti-Theft Protection ---
document.addEventListener('contextmenu', event => event.preventDefault());
document.addEventListener('keydown', function (e) {
    // Disable F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U
    if (e.keyCode === 123 || 
       (e.ctrlKey && e.shiftKey && (e.keyCode === 73 || e.keyCode === 74 || e.keyCode === 67)) || 
       (e.ctrlKey && e.keyCode === 85)) {
        e.preventDefault();
    }
});

const STORAGE_KEY = 'biofalak_state_v3';

// Load or create initial state
let appState = JSON.parse(localStorage.getItem(STORAGE_KEY));
if (!appState || !appState.classes) {
    // Attempt migration from V2 if exists
    const oldState = JSON.parse(localStorage.getItem('biofalak_state_v2'));
    if (oldState) {
        appState = oldState; // We will migrate the points model on load
    } else {
        appState = {
            lang: 'ar',
            teacher: { name: '', school: '', day: '', date: '', period: '' },
            currentSelection: { term: 'Term1', grade: 'Grade10', track: 'General', section: 'Sec1', subject: 'Biology' },
            classes: {}
        };
    }
}

// Ensure default fields for V4 upgrade
if (!appState.currentSelection.term) {
    appState.currentSelection.term = 'Term1';
}

// Ensure default global toolbar states
if (!appState.toolbar) appState.toolbar = { task: 'Summative Assessment', points: 5 };

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

// --- Data Isolation & Key Migration ---
function migrateKeys() {
    if (!appState.classes) return;
    Object.keys(appState.classes).forEach(oldKey => {
        // If key doesn't have a Term prefix (length 3), upgrade it
        if (oldKey.split('-').length === 3) {
            appState.classes[`Term1-${oldKey}`] = appState.classes[oldKey];
            delete appState.classes[oldKey];
        }
    });
}
migrateKeys(); // Run on boot

function getClassKey() {
    const s = appState.currentSelection;
    return `${s.term}-${s.grade}-${s.track}-${s.section}`;
}

function getCurrentClassStudents() {
    const key = getClassKey();
    if (!appState.classes[key]) {
        appState.classes[key] = { students: [] };
    }
    const students = appState.classes[key].students;
    
    // Migrate V2 points to V3 history seamlessly
    students.forEach(s => {
        if (!s.history) {
            s.history = [];
            if (s.points && s.points > 0) {
                s.history.push({ task: 'Legacy Points', points: s.points });
            }
        }
        // Recalculate robust total 
        s.totalPoints = s.history.reduce((sum, h) => sum + h.points, 0);
    });
    
    return students;
}

// --- Localization Dictionary ---
const dictionary = {
    ar: {
        appTitle: 'منصة فلك الأحياء للتميز',
        teacherIdentityTitle: 'إعدادات المعلم والمدرسة', teacherName: 'اسم المعلم', teacherNamePlaceholder: 'أدخل اسمك',
        schoolName: 'اسم المدرسة', schoolNamePlaceholder: 'أدخل اسم المدرسة',
        classSettings: 'إعدادات الفصل الدراسي', term: 'الفصل الدراسي', track: 'المسار', section: 'الشعبة',
        grade: 'الصف الدراسي', subject: 'المادة الدراسية', sessionDetails: 'تفاصيل الحصة',
        day: 'اليوم', period: 'رقم الحصة',
        topLeadersTitle: 'قائمة الصدارة (Top Leaders)',
        studentManagementTitle: 'المهام وسجل الفصل', bulkImport: 'إضافة طلاب', exportMatrix: 'تصدير التقرير (CSV)',
        taskType: 'نوع المهمة (Task)', pointsVal: 'النقاط (Points)', all: 'الكل', bulkActions: 'إجراءات جماعية',
        importStudents: 'استيراد الطلاب', importHelp: 'سيتم الإضافة للفصل المحدد حالياً.', save: 'حفظ', cancel: 'إلغاء',
        certTitle: 'شهادة شكر وتقدير', certSubtitle: 'معاً نحو التميز / Together Towards Excellence',
        certIntro: 'بكل فخر واعتزاز، نُشيد بالجهود المتميزة التي تبذلها الطالبة:',
        certSubjectDesc: 'لتفانيها الرائع وتميزها الاستثنائي خلال حصص مادة:',
        certSchoolLabel: 'المدرسة:', teacherSignLabel: 'المعلمة:', dateSignLabel: 'التاريخ:',
        certRightsFull: 'جميع الحقوق محفوظة باسم الأستاذة أماني كتانه-مدرسة أسماء بنت النعمان الثانوية للبنات 2026',
        // Dropdowns
        Term1: 'الفصل الأول', Term2: 'الفصل الثاني', Term3: 'الفصل الثالث',
        Grade1:'الصف 1', Grade2:'الصف 2', Grade3:'الصف 3', Grade4:'الصف 4', Grade5:'الصف 5', Grade6:'الصف 6',
        Grade7:'الصف 7', Grade8:'الصف 8', Grade9:'الصف 9', Grade10:'الصف 10', Grade11:'الصف 11', Grade12:'الصف 12',
        General:'عام', Advanced:'متقدم', Sec1:'شعبة 1', Sec2:'شعبة 2', Sec3:'شعبة 3', Sec4:'شعبة 4', Sec5:'شعبة 5',
        Science: '🔬 العلوم', Physics: '⚛️ الفيزياء', Biology: '🧬 الأحياء', Chemistry: '🧪 الكيمياء', Math: '📐 الرياضيات', 
        Islamic: '🕌 التربية الإسلامية', Social: '🗺️ الدراسات الاجتماعية', Arabic: '📖 اللغة العربية', English: '📚 اللغة الإنجليزية', 
        French: '🇫🇷 لغة فرنسية', OtherLangs: '🗣️ لغات أخرى', BusinessAdmin: '📈 ادارة أعمال', Health: '⚕️ العلوم الصحية', CCDI: '💻 CCDI',
        // Tasks
        taskPreAss:'Pre-Assessment (تقويم قبلي)', taskFormAss:'Formative Assessment (تقويم تكويني)', taskSumAss:'Summative Assessment (تقويم ختامي)',
        taskHOT:'Higher Order Thinking (تفكير عليا)', taskLab:'Lab Work (عمل مخبري)', taskMap:'Creative Mapping (خرائط إبداعية)',
        taskGroup:'Group Activity (نشاط جماعي)', taskDisc:'Discipline (انضباط)', taskLegacy:'نقاط سابقة',
        place1st: 'المركز الأول', place2nd: 'المركز الثاني', place3rd: 'المركز الثالث',
        certPreviewModal: 'معاينة الشهادة (Certificate Preview)',
        feedbackBtn: 'رأيك يهمنا'
    },
    en: {
        appTitle: 'BioFalak: Together Towards Excellence',
        teacherIdentityTitle: 'Teacher & School Settings', teacherName: 'Teacher Name', teacherNamePlaceholder: 'Enter your name',
        schoolName: 'School Name', schoolNamePlaceholder: 'Enter school name',
        classSettings: 'Class Settings', term: 'Term (Semester)', track: 'Track', section: 'Section',
        grade: 'Grade Level', subject: 'Subject', sessionDetails: 'Session Details',
        day: 'Day', period: 'Period',
        topLeadersTitle: 'Top Leaders',
        studentManagementTitle: 'Tasks & Class Roster', bulkImport: 'Add Students', exportMatrix: 'Export Matrix (CSV)',
        taskType: 'Task Type', pointsVal: 'Points', all: 'All', bulkActions: 'Bulk Actions',
        importStudents: 'Import Students', importHelp: 'Students added to current class only.', save: 'Save', cancel: 'Cancel',
        certTitle: 'Certificate of Appreciation', certSubtitle: 'Together Towards Excellence / معاً نحو التميز',
        certIntro: 'With all pride and honor, we commend the distinguished efforts exerted by the student:',
        certSubjectDesc: 'For her wonderful dedication and exceptional distinction during the lessons of:',
        certSchoolLabel: 'School:', teacherSignLabel: 'Teacher:', dateSignLabel: 'Date:',
        certRightsFull: 'All Rights Reserved to Teacher Amani Kettaneh - Asma Bent Al Noaman Secondary School 2026',
        // Dropdowns
        Term1: 'Term 1', Term2: 'Term 2', Term3: 'Term 3',
        Grade1:'Grade 1', Grade2:'Grade 2', Grade3:'Grade 3', Grade4:'Grade 4', Grade5:'Grade 5', Grade6:'Grade 6',
        Grade7:'Grade 7', Grade8:'Grade 8', Grade9:'Grade 9', Grade10:'Grade 10', Grade11:'Grade 11', Grade12:'Grade 12',
        General:'General', Advanced:'Advanced', Sec1:'Sec 1', Sec2:'Sec 2', Sec3:'Sec 3', Sec4:'Sec 4', Sec5:'Sec 5',
        Science: '🔬 Science', Physics: '⚛️ Physics', Biology: '🧬 Biology', Chemistry: '🧪 Chemistry', Math: '📐 Math', 
        Islamic: '🕌 Islamic Ed', Social: '🗺️ Social Studies', Arabic: '📖 Arabic', English: '📚 English', 
        French: '🇫🇷 French', OtherLangs: '🗣️ Other Languages', BusinessAdmin: '📈 Business Admin', Health: '⚕️ Health Sciences', CCDI: '💻 CCDI',
        // Tasks
        taskPreAss:'Pre-Assessment', taskFormAss:'Formative Assessment', taskSumAss:'Summative Assessment',
        taskHOT:'Higher Order Thinking', taskLab:'Lab Work', taskMap:'Creative Mapping',
        taskGroup:'Group Activity', taskDisc:'Discipline', taskLegacy:'Legacy Points',
        place1st: '1st Place', place2nd: '2nd Place', place3rd: '3rd Place',
        certPreviewModal: 'Certificate Preview',
        feedbackBtn: 'Your Feedback'
    }
};

function t(key) { return dictionary[appState.lang][key] || key; }

function updateUILanguage() {
    document.documentElement.lang = appState.lang;
    document.documentElement.dir = appState.lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.getAttribute('data-i18n')));
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => el.placeholder = t(el.getAttribute('data-i18n-placeholder')));
    document.getElementById('lang-toggle').textContent = appState.lang === 'ar' ? 'English' : 'العربية';
}

// --- Initialization & Dropdowns ---
const configList = {
    term: ['Term1', 'Term2', 'Term3'],
    grade: Array.from({length: 12}, (_, i) => `Grade${i+1}`),
    track: ['General', 'Advanced'],
    section: Array.from({length: 5}, (_, i) => `Sec${i+1}`),
    subject: ['Biology', 'Science', 'Physics', 'Chemistry', 'Math', 'Islamic', 'Social', 'Arabic', 'English', 'French', 'OtherLangs', 'BusinessAdmin', 'Health', 'CCDI']
};

function initDropdown(id, type) {
    const select = document.getElementById(id);
    if (!select) return;
    select.innerHTML = configList[type].map(val => `<option value="${val}">${t(val)}</option>`).join('');
    select.value = appState.currentSelection[type];
    
    // Check if already bound to avoid multiple listeners
    if (!select.hasAttribute('data-bound')) {
        select.addEventListener('change', (e) => {
            appState.currentSelection[type] = e.target.value;
            saveState();
            if (type !== 'subject') renderClassData();
        });
        select.setAttribute('data-bound', 'true');
    }
}

function updateHeaderSubtitle() {
    const s = document.getElementById('dyn-school');
    const t = document.getElementById('dyn-teacher');
    if (s && t) {
        // Hardcoded as requested to keep the brand/rights fixed
        s.textContent = appState.lang === 'ar' ? 'مدرسة أسماء بنت النعمان الثانوية للبنات' : 'Asma Bent Al Noaman Secondary School for Girls';
        t.textContent = appState.lang === 'ar' ? 'الأستاذة أماني كتانه' : 'Teacher Amani Kettaneh';
    }
}


function bindTeacherInputs() {
    const fields = ['name', 'school', 'day', 'date', 'period'];
    fields.forEach(f => {
        const el = document.getElementById(`t-${f}`);
        if(el) {
            el.value = appState.teacher[f] || '';
            el.addEventListener('input', (e) => { 
                appState.teacher[f] = e.target.value; 
                saveState(); 
                if(f === 'name' || f === 'school') updateHeaderSubtitle();
            });
        }
    });

    // Toolbar binders
    const tTask = document.getElementById('global-task');
    const tPts = document.getElementById('global-points');
    tTask.value = appState.toolbar.task;
    tPts.value = appState.toolbar.points;
    
    // Update labels dynamically based on selected points
    document.querySelectorAll('.lbl-val').forEach(el => el.textContent = appState.toolbar.points);

    tTask.addEventListener('change', (e) => { appState.toolbar.task = e.target.value; saveState(); });
    tPts.addEventListener('change', (e) => { 
        appState.toolbar.points = parseInt(e.target.value, 10); 
        document.querySelectorAll('.lbl-val').forEach(el => el.textContent = appState.toolbar.points);
        saveState(); 
    });
}

// --- Core Rendering ---
function renderClassData() {
    const s = appState.currentSelection;
    document.getElementById('active-class-label').textContent = `${t(s.term)} — ${t(s.grade)} — ${t(s.track)} — ${t(s.section)}`;
    
    renderStudents();
    renderTopLeaders();
}

function renderStudents() {
    const students = getCurrentClassStudents();
    const grid = document.getElementById('students-grid');
    
    if (students.length === 0) {
        grid.innerHTML = `<p style="text-align:center; padding: 20px; color: var(--clr-text-muted);">القائمة فارغة.</p>`;
        return;
    }

    grid.innerHTML = students.map(s => `
        <div class="student-row" data-id="${s.id}">
            <div class="sr-info">
                <input type="text" class="sr-name-input" value="${s.name}" onblur="updateStudent('${s.id}', 'name', this.value)">
                
                <label class="sr-attendance">
                    <div class="switch">
                        <input type="checkbox" onchange="updateStudent('${s.id}', 'present', this.checked)" ${s.present ? 'checked' : ''}>
                        <span class="slider"></span>
                    </div>
                </label>
            </div>
            
            <div class="sr-actions">
                <div class="sr-points-badge">${s.totalPoints || 0}</div>
                <button class="pt-btn-v3 pt-add" title="Add Active Points" onclick="applyTaskPoints('${s.id}', 1)">+</button>
                <button class="pt-btn-v3 pt-sub" title="Subtract Active Points" onclick="applyTaskPoints('${s.id}', -1)">-</button>
                
                <button class="btn-cert-icon" onclick="generateCert('${s.id}')" title="Generate Premium Certificate">
                    <i data-lucide="award"></i>
                </button>
                
                <button class="btn-delete" title="Delete Student" onclick="deleteStudent('${s.id}')">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

function renderTopLeaders() {
    const podium = document.getElementById('podium-container');
    const students = getCurrentClassStudents();
    
    // Sort descending by totalPoints
    const sorted = [...students].filter(s => s.totalPoints > 0).sort((a,b) => b.totalPoints - a.totalPoints);
    
    if(sorted.length === 0) {
        podium.innerHTML = `<p style="text-align:center; width:100%; color: var(--clr-text-muted);">لا يوجد بيانات تصدر بعد.</p>`;
        return;
    }

    // Get strictly 1st, 2nd, 3rd logic (allows ties but for visual simplicity we just take index 0, 1, 2)
    const leadersHtml = [];
    
    // 1st Place
    if(sorted[0]) leadersHtml.push(`
        <div class="podium-card rank-1">
            <i data-lucide="star" class="spin-star"></i>
            <div class="pod-icon-wrap">
                <i data-lucide="trophy"></i>
                <span class="pod-place">${t('place1st')}</span>
            </div>
            <div class="pod-info">
                <span class="pod-name">${sorted[0].name}</span>
                <span class="pod-pts">${sorted[0].totalPoints} pts</span>
            </div>
        </div>
    `);
    
    // 2nd Place
    if(sorted[1]) leadersHtml.push(`
        <div class="podium-card rank-2">
            <div class="pod-icon-wrap">
                <i data-lucide="medal"></i>
                <span class="pod-place">${t('place2nd')}</span>
            </div>
            <div class="pod-info">
                <span class="pod-name">${sorted[1].name}</span>
                <span class="pod-pts">${sorted[1].totalPoints} pts</span>
            </div>
        </div>
    `);

    // 3rd Place
    if(sorted[2]) leadersHtml.push(`
        <div class="podium-card rank-3">
            <div class="pod-icon-wrap">
                <i data-lucide="award"></i>
                <span class="pod-place">${t('place3rd')}</span>
            </div>
            <div class="pod-info">
                <span class="pod-name">${sorted[2].name}</span>
                <span class="pod-pts">${sorted[2].totalPoints} pts</span>
            </div>
        </div>
    `);

    podium.innerHTML = leadersHtml.join('');
    lucide.createIcons();
}

// --- Data Operations (V3) ---
window.updateStudent = function(id, field, value) {
    const students = getCurrentClassStudents();
    const s = students.find(x => x.id === id);
    if(s) {
        s[field] = value;
        saveState();
        if(field === 'present') renderStudents();
    }
};

window.applyTaskPoints = function(id, multiplier) {
    // multiplier is 1 (add) or -1 (subtract)
    const students = getCurrentClassStudents();
    const s = students.find(x => x.id === id);
    if (!s) return;
    
    const pointsToApply = appState.toolbar.points * multiplier;
    const taskName = appState.toolbar.task;

    s.history.push({ task: taskName, points: pointsToApply, ts: Date.now() });
    
    // Recalculate robust total
    s.totalPoints = s.history.reduce((sum, h) => sum + h.points, 0);
    // Floor to zero? Or allow negative totals? usually floor to zero in schools, but history keeps negative.
    if(s.totalPoints < 0) s.totalPoints = 0;

    saveState();
    renderClassData();
};

window.deleteStudent = function(id) {
    const msg = appState.lang === 'ar' ? 'هل أنت متأكد من حذف بيانات هذه الطالبة تماماً؟' : 'Are you sure you want to delete this student completely?';
    if(confirm(msg)) {
        const key = getClassKey();
        appState.classes[key].students = appState.classes[key].students.filter(x => x.id !== id);
        saveState();
        renderClassData();
    }
};

window.appMarkAllPresent = function() {
    const msg = appState.lang === 'ar' ? 'هل أنت متأكد من تسجيل الحضور لجميع طالبات هذا الفصل؟' : 'Are you sure you want to mark all students present?';
    if(confirm(msg)) {
        const students = getCurrentClassStudents();
        students.forEach(s => s.present = true);
        saveState();
        renderStudents();
    }
}

window.appClearAllPoints = function() {
    const msg = appState.lang === 'ar' ? 'تحذير: هل أنت متأكد من تصفير وإزالة جميع نقاط الطالبات في هذا الفصل؟ لا يمكن التراجع عن هذا الإجراء.' : 'Warning: Are you sure you want to clear all points for this class? This cannot be undone.';
    if(confirm(msg)) {
        const students = getCurrentClassStudents();
        students.forEach(s => {
            s.history = [];
            s.totalPoints = 0;
        });
        saveState();
        renderClassData();
    }
}

window.appMarkAllAbsent = function() {
    const msg = appState.lang === 'ar' ? 'هل أنت متأكد من تسجيل الغياب لجميع طالبات هذا الفصل؟' : 'Are you sure you want to mark all students absent?';
    if(confirm(msg)) {
        const students = getCurrentClassStudents();
        students.forEach(s => s.present = false);
        saveState();
        renderStudents();
    }
}

// --- Forms Link Integration ---
window.openFormsLink = function() {
    const currentUrl = appState.formsUrl || '';
    const msg = appState.lang === 'ar'
        ? 'أدخل رابط نموذج Microsoft Forms أو Google Forms للتقييم (رأيك يهمنا):\n\nالرابط الحالي: ' + (currentUrl || 'لم يتم الإعداد بعد')
        : 'Enter your Microsoft Forms or Google Forms URL for evaluation (Your opinion matters):\n\nCurrent URL: ' + (currentUrl || 'Not set yet');
    const url = prompt(msg, currentUrl);
    if (url !== null) {
        if (url.trim() === '') {
            // Clear the saved URL
            appState.formsUrl = '';
            saveState();
            alert(appState.lang === 'ar' ? 'تم إزالة رابط الفورمز.' : 'Forms link removed.');
        } else {
            appState.formsUrl = url.trim();
            saveState();
            window.open(appState.formsUrl, '_blank');
        }
    } else if (currentUrl) {
        // User cancelled but there's a saved URL — open it
        window.open(currentUrl, '_blank');
    }
}

// --- Bulk Add/Sub Dropdowns (1-20) ---
function initBulkDropdowns() {
    const addSel = document.getElementById('bulk-add-select');
    const subSel = document.getElementById('bulk-sub-select');
    if (!addSel || !subSel) return;

    // Reset to only the placeholder (safe to call on language switch too)
    addSel.innerHTML = `<option value="">${appState.lang === 'ar' ? 'منح للكل' : 'Give All'}</option>`;
    subSel.innerHTML = `<option value="">${appState.lang === 'ar' ? 'حذف للكل' : 'Sub All'}</option>`;

    // Populate 1-20 options
    for (let i = 1; i <= 20; i++) {
        addSel.innerHTML += `<option value="${i}">+${i} ${appState.lang === 'ar' ? 'للكل' : 'All'}</option>`;
        subSel.innerHTML += `<option value="${i}">−${i} ${appState.lang === 'ar' ? 'للكل' : 'All'}</option>`;
    }

    // Clone nodes to remove old listeners
    const newAdd = addSel.cloneNode(true);
    const newSub = subSel.cloneNode(true);
    addSel.parentNode.replaceChild(newAdd, addSel);
    subSel.parentNode.replaceChild(newSub, subSel);

    newAdd.addEventListener('change', (e) => {
        const pts = parseInt(e.target.value, 10);
        if (!pts) return;
        const msg = appState.lang === 'ar'
            ? `هل تريد إضافة ${pts} نقطة لجميع الطالبات؟`
            : `Add ${pts} points to all students?`;
        if (confirm(msg)) {
            const savedPts = appState.toolbar.points;
            const savedTask = appState.toolbar.task;
            appState.toolbar.points = pts;
            getCurrentClassStudents().forEach(s => window.applyTaskPoints(s.id, 1));
            appState.toolbar.points = savedPts;
            appState.toolbar.task = savedTask;
        }
        e.target.selectedIndex = 0;
    });

    newSub.addEventListener('change', (e) => {
        const pts = parseInt(e.target.value, 10);
        if (!pts) return;
        const msg = appState.lang === 'ar'
            ? `هل تريد خصم ${pts} نقطة من جميع الطالبات؟`
            : `Subtract ${pts} points from all students?`;
        if (confirm(msg)) {
            const savedPts = appState.toolbar.points;
            const savedTask = appState.toolbar.task;
            appState.toolbar.points = pts;
            getCurrentClassStudents().forEach(s => window.applyTaskPoints(s.id, -1));
            appState.toolbar.points = savedPts;
            appState.toolbar.task = savedTask;
        }
        e.target.selectedIndex = 0;
    });
}

function addBulkStudents(names) {
    const students = getCurrentClassStudents();
    const limit = 50;
    const availableSlots = limit - students.length;

    if (availableSlots <= 0) {
        alert(appState.lang === 'ar' ? 'تم الوصول للحد الأقصى (50 طالبة) في هذا الفصل.' : 'Maximum limit of 50 students reached for this class.');
        return;
    }

    // Filter empty names first
    let validNames = names.map(n => n.trim()).filter(n => n.length > 0);

    if (validNames.length > availableSlots) {
        alert(appState.lang === 'ar' 
            ? `تنبيه: يمكنك إضافة ${availableSlots} طالبة فقط للوصول للحد الأقصى (50). سيتم تجاهل الأسماء الزائدة.` 
            : `Notice: You can only add ${availableSlots} more students to reach the max (50). Extra names will be ignored.`);
        validNames = validNames.slice(0, availableSlots);
    }

    const newStudents = validNames.map(name => ({
        id: Date.now() + Math.random().toString(36).substr(2, 5),
        name: name,
        present: true,
        history: [],
        totalPoints: 0
    }));

    const key = getClassKey();
    appState.classes[key].students = [...students, ...newStudents];
    saveState();
    renderClassData();
}




// --- CSV Matrix Exporter ---
document.getElementById('export-csv-btn').addEventListener('click', () => {
    const students = getCurrentClassStudents();
    if(students.length === 0) return alert('لا يوجد طلاب لتصدير البيانات.');

    // 1. Find all unique tasks ever registered in this class instance
    const uniqueTasksSet = new Set();
    students.forEach(s => {
        if(s.history) s.history.forEach(h => uniqueTasksSet.add(h.task));
    });
    const uniqueTasks = Array.from(uniqueTasksSet);

    // 2. Build Header Row
    // [Student Name, Total Points, Task 1, Task 2...]
    const headers = ['اسم الطالب', 'مجموع النقاط', ...uniqueTasks.map(tTask => tTask)];
    
    // 3. Build Body Rows
    const rows = students.map(s => {
        // Aggregate points per task for this student
        const taskScores = {};
        if(s.history) {
            s.history.forEach(h => {
                taskScores[h.task] = (taskScores[h.task] || 0) + h.points;
            });
        }
        
        const rowData = [
            `"${s.name}"`, 
            s.totalPoints || 0
        ];
        
        uniqueTasks.forEach(task => {
            rowData.push(taskScores[task] || 0);
        });
        
        return rowData.join(',');
    });

    // 4. Combine & Download (Adding UTF-8 BOM for Excel)
    const csvContent = "\uFEFF" + headers.join(',') + "\n" + rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const s = appState.currentSelection;
    const filename = `تقرير_${appState.teacher.name || 'الفصل'}_${s.grade}_${s.track}_${s.section}.csv`;

    const downloader = document.getElementById('csv-downloader');
    downloader.href = url;
    downloader.setAttribute('download', filename);
    downloader.click();
});


// --- Event Listeners ---

// Language toggle
document.getElementById('lang-toggle').addEventListener('click', () => {
    appState.lang = appState.lang === 'ar' ? 'en' : 'ar';
    saveState();
    updateUILanguage();
    ['term','grade','track','section','subject'].forEach(type => initDropdown(`t-${type}`, type));
    initBulkDropdowns();
    renderClassData();
});

// Import modal
document.getElementById('import-btn').addEventListener('click', () => {
    document.getElementById('import-text').value = '';
    document.getElementById('import-modal').classList.remove('hidden');
});
document.getElementById('cancel-import').addEventListener('click', () => {
    document.getElementById('import-modal').classList.add('hidden');
});
document.getElementById('save-import').addEventListener('click', () => {
    const text = document.getElementById('import-text').value;
    const names = text.split(/[\n,]+/).map(n => n.trim()).filter(n => n);
    addBulkStudents(names);
    document.getElementById('import-modal').classList.add('hidden');
});

// Bulk attendance & clear event listeners
const btnPresent = document.getElementById('bulk-present-btn');
if (btnPresent) btnPresent.addEventListener('click', () => window.appMarkAllPresent());

const btnAbsent = document.getElementById('bulk-absent-btn');
if (btnAbsent) btnAbsent.addEventListener('click', () => window.appMarkAllAbsent());

const btnClear = document.getElementById('bulk-clear-btn');
if (btnClear) btnClear.addEventListener('click', () => window.appClearAllPoints());

// --- Certificate Engine (V3) ---
let currentCertStudent = null;

window.generateCert = async function(id) {
    const students = getCurrentClassStudents();
    const s = students.find(x => x.id === id);
    if(!s) return;
    currentCertStudent = s;

    // Use Subject instead of Task for the new V3 Certificate
    let activeSubject = t(appState.currentSelection.subject);

    // Safe element updater
    const setTxt = (id, val) => { const e = document.getElementById(id); if(e) e.textContent = val; };

    setTxt('cert-student-name', s.name);
    setTxt('cert-active-subject', activeSubject);
    setTxt('cert-school-val', appState.teacher.school || (appState.lang==='ar' ? 'أسماء بنت النعمان الثانوية' : 'Asma Bent Al Noaman Secondary'));
    setTxt('cert-teacher-val', appState.teacher.name || (appState.lang==='ar' ? 'أماني كتانه' : 'Amani Kettaneh'));
    setTxt('cert-date-val', appState.teacher.date || new Date().toISOString().split('T')[0]);

    // Random Quote Generator
    const quotesAR = [
        "نجاحكِ اليوم هو ثمرة جهدكِ بالأمس، استمري في التميز.",
        "من جد وجد، ومن زرع حصد، بوركت جهودكِ الرائعة.",
        "الارتقاء بالمعرفة هو طريق المستقبل المشرق.",
        "التميز يكمن في الإصرار والمثابرة الدائمة الطموحة."
    ];
    const quotesEN = [
        "Success is a journey not a destination, keep shining.",
        "Hard work forever pays, bless your wonderful efforts.",
        "Rising with knowledge is the path to a bright future.",
        "Excellence lies in persistence and endless dedication."
    ];
    const quoteArr = appState.lang === 'ar' ? quotesAR : quotesEN;
    const rndQuote = quoteArr[Math.floor(Math.random() * quoteArr.length)];
    const quoteEl = document.getElementById('cert-quote');
    if (quoteEl) quoteEl.textContent = `"${rndQuote}"`;

    // Show modal instead of hidden generation
    document.getElementById('cert-modal').classList.remove('hidden');
    
    // Auto-scale depending on window size so it fits perfectly on screen
    setTimeout(() => {
        const wrapper = document.getElementById('cert-preview-wrapper');
        const cert = document.getElementById('certificate-template');
        const scale = Math.min((wrapper.clientWidth - 40) / 1123, 1); // 1123 is template width
        cert.style.transform = `scale(${scale})`;
        cert.style.transformOrigin = 'top center';
        wrapper.style.height = `${(794 * scale) + 40}px`; // update wrapper height
    }, 50);
};

document.getElementById('close-cert-modal').addEventListener('click', () => {
    document.getElementById('cert-modal').classList.add('hidden');
});

document.getElementById('download-cert-btn').addEventListener('click', async () => {
    if(!currentCertStudent) return;
    const btn = document.getElementById('download-cert-btn');
    const s = currentCertStudent;
    
    // Indicate loading
    btn.disabled = true;
    const originalText = btn.innerHTML;
    btn.innerHTML = `<i data-lucide="loader" class="spin"></i> جاري التحضير...`;
    lucide.createIcons();

    try {
        const template = document.getElementById('certificate-template');
        
        // Temporarily reset zoom to absolute 1 for perfect 4k render quality
        template.style.transform = 'scale(1)';
        
        const canvas = await html2canvas(template, { 
            scale: 2, 
            backgroundColor: '#fdfcf0'
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jspdf.jsPDF('l', 'mm', 'a4'); 
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`شهادة_تميز_${s.name}.pdf`);
        
        // Close modal when done
        document.getElementById('cert-modal').classList.add('hidden');
    } catch (err) {
        console.error("Export failure", err);
        alert("Failed to export Certificate PDF.");
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalText;
        lucide.createIcons();
    }
});

// --- Forms Integration ---
window.openFormsLink = function() {
    window.open('https://forms.gle/zT5Gw2mSBNayV4j17', '_blank');
};

const formsBtn = document.getElementById('forms-link-btn');
if (formsBtn) {
    formsBtn.addEventListener('click', window.openFormsLink);
}

// --- Boot Strap ---
function boot() {
    updateUILanguage();
    updateHeaderSubtitle();
    ['term', 'grade', 'track', 'section', 'subject'].forEach(type => initDropdown(`t-${type}`, type));
    bindTeacherInputs();
    initBulkDropdowns();
    renderClassData();
    lucide.createIcons();
}

boot();
