// IndexedDB Setup
let db;
const dbName = 'ExamSystemDB';
const stores = ['courses', 'questions', 'results'];

let currentUser = JSON.parse(sessionStorage.getItem('examSystemUser')) || null;

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, 1);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            stores.forEach(store => {
                if (!db.objectStoreNames.contains(store)) {
                    db.createObjectStore(store, { keyPath: 'id', autoIncrement: true });
                }
            });
        };
    });
}

// Database Operations
function addToStore(storeName, data) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.add(data);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
}

function updateStore(storeName, data) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.put(data);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
}

// Custom Modal Helpers
function showAlert(message, title = 'Notification') {
    return new Promise((resolve) => {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').innerHTML = message;
        document.getElementById('modalCancelBtn').style.display = 'none';
        document.getElementById('modalConfirmBtn').textContent = 'OK';
        document.getElementById('modalOverlay').style.display = 'flex';
        
        const confirmBtn = document.getElementById('modalConfirmBtn');
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        
        newConfirmBtn.addEventListener('click', () => {
            document.getElementById('modalOverlay').style.display = 'none';
            resolve(true);
        });
    });
}

function showConfirm(message, title = 'Confirm Action') {
    return new Promise((resolve) => {
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalMessage').innerHTML = message;
        document.getElementById('modalCancelBtn').style.display = 'inline-block';
        document.getElementById('modalConfirmBtn').textContent = 'Confirm';
        document.getElementById('modalOverlay').style.display = 'flex';
        
        const confirmBtn = document.getElementById('modalConfirmBtn');
        const cancelBtn = document.getElementById('modalCancelBtn');
        
        const newConfirmBtn = confirmBtn.cloneNode(true);
        const newCancelBtn = cancelBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        
        newConfirmBtn.addEventListener('click', () => {
            document.getElementById('modalOverlay').style.display = 'none';
            resolve(true);
        });
        
        newCancelBtn.addEventListener('click', () => {
            document.getElementById('modalOverlay').style.display = 'none';
            resolve(false);
        });
    });
}

function getFromStore(storeName, key) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const request = store.get(key);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
}

function getAllFromStore(storeName) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const request = store.getAll();
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result);
    });
}

function deleteFromStore(storeName, key) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.delete(key);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve();
    });
}

function clearStore(storeName) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const request = store.clear();
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve();
    });
}

// UI Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    
    // Header links update based on user role
    const adminLinks = document.getElementById('adminLinks');
    const userInfo = document.getElementById('userInfo');

    if (adminLinks) adminLinks.style.display = 'none';
    if (userInfo) userInfo.style.display = 'none';

    if (currentUser) {
        if (userInfo) userInfo.style.display = 'flex';
        if (currentUser.role === 'student') {
            document.getElementById('userNameDisplay').textContent = currentUser.name;
        } else {
            document.getElementById('userNameDisplay').textContent = 'Administrator';
            if (adminLinks) adminLinks.style.display = 'flex';
        }
    }

    if (sectionId === 'student' && currentUser?.role === 'student') {
        loadCoursesStudent();
        const dateEl = document.getElementById('currentDateDisplay');
        if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    } else if (sectionId === 'admin' && (currentUser?.role === 'admin' || !currentUser)) {
        // Fallback: if we're trying to show admin section, ensure role check is passed or user is set
        if (!currentUser) {
            currentUser = JSON.parse(sessionStorage.getItem('examSystemUser'));
        }
        if (currentUser?.role === 'admin') {
            showAdminView('courses');
        } else {
            showSection('adminLogin');
        }
    }
    
    if (window.lucide) lucide.createIcons();
}

function showAdminView(viewId) {
    document.querySelectorAll('.admin-view').forEach(v => v.style.display = 'none');
    document.querySelectorAll('.admin-nav button').forEach(b => b.classList.remove('active'));
    
    const viewMap = {
        'courses': 'coursesAdmin',
        'questions': 'questionsAdmin',
        'students': 'studentsAdmin'
    };
    
    document.getElementById(viewMap[viewId]).style.display = 'block';
    const navBtn = document.querySelector(`.admin-nav button[onclick="showAdminView('${viewId}')"]`);
    if(navBtn) navBtn.classList.add('active');
    
    if (viewId === 'courses') {
        loadCoursesAdmin();
    } else if (viewId === 'questions') {
        loadQuestionsAdmin();
    } else if (viewId === 'students') {
        loadStudentsAdmin();
    }
    
    if (window.lucide) lucide.createIcons();
}

// Authentication
function handleRouting() {
    const hash = window.location.hash;
    if (hash === '#admin-login') {
        showSection('adminLogin');
    } else if (!currentUser) {
        showSection('studentLogin');
    } else if (currentUser.role === 'admin') {
        showSection('admin');
    } else {
        showSection('student');
    }
}

window.addEventListener('hashchange', handleRouting);

function studentLogin(event) {
    event.preventDefault();
    const name = document.getElementById('studentName').value.trim();
    const indexNumber = document.getElementById('studentIndex').value.trim();

    if (!name || !indexNumber) {
        showAlert('Please enter both name and index number.');
        return;
    }

    currentUser = { role: 'student', name, indexNumber };
    sessionStorage.setItem('examSystemUser', JSON.stringify(currentUser));
    window.location.hash = ''; // clear hash
    showSection('student');
}

function adminLogin(event) {
    event.preventDefault();
    const code = document.getElementById('adminCode').value.trim();

    if (code === 'admin123') {
        currentUser = { role: 'admin' };
        sessionStorage.setItem('examSystemUser', JSON.stringify(currentUser));
        
        // Redirect to admin portal via hash change or direct call
        if (window.location.hash === '#admin-login') {
            window.location.hash = ''; // This triggers handleRouting
        } else {
            handleRouting();
        }
    } else {
        showAlert('Invalid admin code.', 'Access Denied');
    }
}

function logout() {
    currentUser = null;
    sessionStorage.removeItem('examSystemUser');
    window.location.hash = '';
    handleRouting();
}

// ADMIN FUNCTIONS - Courses
let editingCourseId = null;

async function addCourse(event) {
    event.preventDefault();
    const name = document.getElementById('courseName').value;
    const description = document.getElementById('courseDescription').value;
    const questionCount = parseInt(document.getElementById('courseQuestionCount').value) || 10;

    if (!name.trim()) return showAlert('Please enter a course name');

    try {
        const courseData = { 
            name: name.trim(), 
            description: description.trim(), 
            questionCount: questionCount,
            createdAt: new Date() 
        };

        if (editingCourseId) {
            courseData.id = editingCourseId;
            await updateStore('courses', courseData);
            showAlert('Course updated!');
            cancelCourseEdit();
        } else {
            const existingCourses = await getAllFromStore('courses');
            const courseExists = existingCourses.some(c => c.name.trim().toLowerCase() === name.trim().toLowerCase());
            
            if (courseExists) {
                return showAlert('A course with this name already exists!');
            }

            await addToStore('courses', courseData);
            showAlert('Course added successfully!');
            document.getElementById('courseName').value = '';
            document.getElementById('courseDescription').value = '';
            document.getElementById('courseQuestionCount').value = '10';
        }
        
        loadCoursesAdmin();
        updateQuestionCoursesDropdown();
    } catch (error) {
        showAlert('Error saving course: ' + error.message);
    }
}

async function editCourse(courseId) {
    try {
        const course = await getFromStore('courses', courseId);
        editingCourseId = courseId;
        
        document.getElementById('courseName').value = course.name;
        document.getElementById('courseDescription').value = course.description || '';
        document.getElementById('courseQuestionCount').value = course.questionCount || 10;
        
        document.getElementById('courseFormTitle').textContent = 'Edit Course';
        document.getElementById('courseSubmitBtn').textContent = 'Update Course';
        document.getElementById('cancelCourseEditBtn').style.display = 'inline-block';
        
        document.getElementById('coursesAdmin').scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        showAlert('Error loading course for edit: ' + error.message);
    }
}

function cancelCourseEdit() {
    editingCourseId = null;
    document.getElementById('courseName').value = '';
    document.getElementById('courseDescription').value = '';
    document.getElementById('courseQuestionCount').value = '10';
    
    document.getElementById('courseFormTitle').textContent = 'Add New Course';
    document.getElementById('courseSubmitBtn').textContent = 'Add Course';
    document.getElementById('cancelCourseEditBtn').style.display = 'none';
}

async function loadCoursesAdmin() {
    try {
        const courses = await getAllFromStore('courses');
        const tbody = document.getElementById('coursesTable');
        tbody.innerHTML = '';

        if (courses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="padding: 40px; text-align: center; color: var(--text-muted);">No courses found. Add your first course to begin.</td></tr>';
            return;
        }

        for (const course of courses) {
            const questions = await getAllFromStore('questions');
            const questionCount = questions.filter(q => q.courseId === course.id).length;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <div style="font-weight: 600;">${course.name}</div>
                    <div style="font-size: 12px; color: var(--text-muted);">${course.description || 'No description'}</div>
                </td>
                <td>
                    <span class="badge">${questionCount} Questions</span>
                </td>
                <td>
                    <div style="display:flex; gap:8px;">
                        <button class="btn-secondary" style="padding: 6px 10px;" onclick="editCourse(${course.id})" title="Edit"><i data-lucide="edit-2" size="14"></i></button>
                        <button class="btn-secondary" style="padding: 6px 10px; color: var(--danger);" onclick="deleteCourse(${course.id})" title="Delete"><i data-lucide="trash-2" size="14"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(row);
        }
        if (window.lucide) lucide.createIcons();
    } catch (error) {
        showAlert('Error loading courses: ' + error.message);
    }
}

async function deleteCourse(courseId) {
    if (!await showConfirm('Delete this course? This will also delete all associated questions.')) return;
    try {
        await deleteFromStore('courses', courseId);
        loadCoursesAdmin();
        updateQuestionCoursesDropdown();
    } catch (error) {
        showAlert('Error deleting course: ' + error.message);
    }
}

async function updateQuestionCoursesDropdown() {
    try {
        const courses = await getAllFromStore('courses');
        const select = document.getElementById('questionCourse');
        const bulkSelect = document.getElementById('bulkImportCourse');
        const filterSelect = document.getElementById('courseFilter');
        
        if(!select || !filterSelect) return;

        const currentValue = select.value;
        const currentBulkValue = bulkSelect ? bulkSelect.value : "";
        const currentFilterValue = filterSelect.value;
        
        select.innerHTML = '<option value="">-- Select Course --</option>';
        if(bulkSelect) bulkSelect.innerHTML = '<option value="">-- Select Course --</option>';
        filterSelect.innerHTML = '<option value="">All Courses</option>';
        
        courses.forEach(course => {
            const option = document.createElement('option');
            option.value = course.id;
            option.textContent = course.name;
            select.appendChild(option.cloneNode(true));
            if(bulkSelect) bulkSelect.appendChild(option.cloneNode(true));
            
            const filterOption = document.createElement('option');
            filterOption.value = course.id;
            filterOption.textContent = course.name;
            filterSelect.appendChild(filterOption);
        });
        
        select.value = currentValue;
        if(bulkSelect) bulkSelect.value = currentBulkValue;
        filterSelect.value = currentFilterValue;
    } catch (error) {
        console.error('Error updating courses: ' + error.message);
    }
}

// ADMIN FUNCTIONS - Questions
let editingQuestionId = null;

function updateQuestionType() {
    const type = document.getElementById('questionType').value;
    const optionsContainer = document.getElementById('optionsContainer');
    const correctAnswerContainer = document.getElementById('correctAnswerContainer');
    
    optionsContainer.innerHTML = '';
    correctAnswerContainer.innerHTML = '';

    if (type === 'multiple-choice' || type === 'multiple-select') {
        optionsContainer.innerHTML = `
            <label>Options (enter at least 2)</label>
            <div id="optionsInputs" style="display:flex; flex-direction:column; gap:10px;">
                ${Array(4).fill().map((_, i) => `
                    <div style="display:flex; gap:10px;">
                        <input type="text" class="option-text" placeholder="Option ${i + 1}" style="flex:1;" required oninput="updateCorrectAnswerDropdown()">
                        ${i >= 2 ? `<button type="button" class="btn-danger" onclick="this.parentElement.remove(); updateOptions();">Remove</button>` : ''}
                    </div>
                `).join('')}
            </div>
            <button type="button" class="btn-secondary" onclick="addOption()" style="margin-top:10px; width:fit-content;">+ Add Option</button>
        `;

        if (type === 'multiple-choice') {
            correctAnswerContainer.innerHTML = `
                <label>Correct Answer *</label>
                <select id="correctAnswer" required>
                    <option value="">-- Select Correct Option --</option>
                    ${Array(4).fill().map((_, i) => `<option value="${i}">Option ${i + 1}</option>`).join('')}
                </select>
            `;
        } else {
            // multiple-select
            correctAnswerContainer.innerHTML = `
                <label>Correct Answers (Select at least 1) *</label>
                <div id="correctAnswerCheckboxes" style="display:flex; flex-direction:column; gap:8px; margin-top:5px;">
                    ${Array(4).fill().map((_, i) => `
                        <label style="display:flex; align-items:center; gap:10px; font-weight:normal; cursor:pointer;">
                            <input type="checkbox" name="correctAnswerArr" value="${i}"> Option ${i + 1}
                        </label>
                    `).join('')}
                </div>
            `;
        }
    } else if (type === 'true-false') {
        correctAnswerContainer.innerHTML = `
            <label>Correct Answer *</label>
            <select id="correctAnswer" required>
                <option value="">-- Select Correct Answer --</option>
                <option value="true">True</option>
                <option value="false">False</option>
            </select>
        `;
    } else if (type === 'short-answer') {
        correctAnswerContainer.innerHTML = `
            <label>Correct Answer(s) (comma-separated)</label>
            <textarea id="correctAnswer" required></textarea>
        `;
    }
}

function updateOptions() {
    const inputs = document.querySelectorAll('.option-text');
    inputs.forEach((input, index) => {
        input.placeholder = `Option ${index + 1}`;
    });
    updateCorrectAnswerDropdown();
}

function updateCorrectAnswerDropdown() {
    const type = document.getElementById('questionType').value;
    if (type !== 'multiple-choice' && type !== 'multiple-select') return;
    
    const inputs = document.querySelectorAll('.option-text');

    if (type === 'multiple-choice') {
        const select = document.getElementById('correctAnswer');
        if (!select) return;
        
        const currentVal = select.value;
        const selectedOptionText = currentVal !== "" ? (inputs[parseInt(currentVal)]?.value || "") : "";
        
        let html = '<option value="">-- Select Correct Option --</option>';
        inputs.forEach((input, i) => {
            const text = input.value.trim() || `Option ${i + 1}`;
            html += `<option value="${i}">${text}</option>`;
        });
        select.innerHTML = html;
        
        if (selectedOptionText) {
            const newIndex = Array.from(inputs).findIndex(inp => inp.value === selectedOptionText);
            if (newIndex !== -1) {
                select.value = newIndex;
                return;
            }
        }

        if (currentVal && parseInt(currentVal) < inputs.length) {
            select.value = currentVal;
        }
    } else {
        // multiple-select
        const container = document.getElementById('correctAnswerCheckboxes');
        if (!container) return;

        // Keep track of which ones were checked
        const checkedIndices = Array.from(document.querySelectorAll('input[name="correctAnswerArr"]:checked')).map(cb => parseInt(cb.value));
        
        let html = '';
        inputs.forEach((input, i) => {
            const text = input.value.trim() || `Option ${i + 1}`;
            const isChecked = checkedIndices.includes(i);
            html += `
                <label style="display:flex; align-items:center; gap:10px; font-weight:normal; cursor:pointer;">
                    <input type="checkbox" name="correctAnswerArr" value="${i}" ${isChecked ? 'checked' : ''}> ${text}
                </label>
            `;
        });
        container.innerHTML = html;
    }
}

function addOption() {
    const container = document.getElementById('optionsInputs');
    const newOption = document.createElement('div');
    newOption.style = "display:flex; gap:10px;";
    newOption.innerHTML = `
        <input type="text" class="option-text" style="flex:1;" required oninput="updateCorrectAnswerDropdown()">
        <button type="button" class="btn-danger" onclick="this.parentElement.remove(); updateOptions();">Remove</button>
    `;
    container.appendChild(newOption);
    updateOptions();
}

async function addQuestion(event) {
    event.preventDefault();
    
    const courseId = parseInt(document.getElementById('questionCourse').value);
    const type = document.getElementById('questionType').value;
    const text = document.getElementById('questionText').value;

    if (!courseId || !type || !text.trim()) return showAlert('Please fill in all required fields');

    let correctAnswer = '';
    let options = [];

    if (type === 'multiple-choice') {
        options = Array.from(document.querySelectorAll('.option-text')).map(input => input.value.trim()).filter(val => val);
        if (options.length < 2) return showAlert('At least 2 options required');
        correctAnswer = document.getElementById('correctAnswer').value;
        if (correctAnswer === "") return showAlert('Select the correct answer');
    } else if (type === 'multiple-select') {
        options = Array.from(document.querySelectorAll('.option-text')).map(input => input.value.trim()).filter(val => val);
        if (options.length < 2) return showAlert('At least 2 options required');
        const selected = Array.from(document.querySelectorAll('input[name="correctAnswerArr"]:checked')).map(cb => parseInt(cb.value));
        if (selected.length === 0) return showAlert('Select at least one correct answer');
        correctAnswer = selected; // Save as array
    } else if (type === 'true-false') {
        correctAnswer = document.getElementById('correctAnswer').value;
        if (!correctAnswer) return showAlert('Select the correct answer');
        options = ['True', 'False'];
    } else if (type === 'short-answer') {
        correctAnswer = document.getElementById('correctAnswer').value.trim();
        if (!correctAnswer) return showAlert('Enter correct answer');
    }

    try {
        const questionData = { courseId, type, text: text.trim(), options, correctAnswer, createdAt: new Date() };
        
        if (editingQuestionId) {
            questionData.id = editingQuestionId;
            await updateStore('questions', questionData);
            showAlert('Question updated!');
            cancelEdit();
        } else {
            // Check for duplicate question in same course
            const existingQuestions = await getAllFromStore('questions');
            const isDuplicate = existingQuestions.some(q => 
                q.courseId === courseId && 
                q.text.trim().toLowerCase() === text.trim().toLowerCase()
            );

            if (isDuplicate) {
                return showAlert('This question already exists in the selected course.');
            }

            await addToStore('questions', questionData);
            showAlert('Question added!');
            document.getElementById('questionText').value = '';
            updateQuestionType();
        }
        
        loadQuestionsAdmin();
    } catch (error) {
        showAlert('Error saving question: ' + error.message);
    }
}

async function editQuestion(questionId) {
    try {
        const q = await getFromStore('questions', questionId);
        editingQuestionId = questionId;
        
        // Populate form
        document.getElementById('questionCourse').value = q.courseId;
        document.getElementById('questionType').value = q.type;
        updateQuestionType(); // Rebuild options container
        document.getElementById('questionText').value = q.text;
        
        if (q.type === 'multiple-choice' || q.type === 'multiple-select') {
            const container = document.getElementById('optionsInputs');
            container.innerHTML = ''; // Clear defaults
            
            q.options.forEach((opt, idx) => {
                const newOption = document.createElement('div');
                newOption.style = "display:flex; gap:10px;";
                newOption.innerHTML = `
                    <input type="text" class="option-text" value="${opt}" style="flex:1;" required oninput="updateCorrectAnswerDropdown()">
                    ${idx >= 2 ? `<button type="button" class="btn-danger" onclick="this.parentElement.remove(); updateOptions();">Remove</button>` : ''}
                `;
                container.appendChild(newOption);
            });
            updateOptions();
            
            if (q.type === 'multiple-choice') {
                document.getElementById('correctAnswer').value = q.correctAnswer;
            } else {
                // multiple-select
                const correctIndices = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
                document.querySelectorAll('input[name="correctAnswerArr"]').forEach(cb => {
                    if (correctIndices.includes(parseInt(cb.value))) cb.checked = true;
                });
            }
        } else if (q.type === 'true-false' || q.type === 'short-answer') {
            document.getElementById('correctAnswer').value = q.correctAnswer;
        }
        
        // Update UI
        document.getElementById('questionFormTitle').textContent = 'Edit Question';
        document.getElementById('questionSubmitBtn').textContent = 'Update Question';
        document.getElementById('cancelEditBtn').style.display = 'inline-block';
        
        // Scroll to form
        document.getElementById('questionsAdmin').scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        showAlert('Error loading question for edit: ' + error.message);
    }
}

function cancelEdit() {
    editingQuestionId = null;
    document.getElementById('questionText').value = '';
    document.getElementById('questionType').value = '';
    updateQuestionType();
    
    document.getElementById('questionFormTitle').textContent = 'Add New Question';
    document.getElementById('questionSubmitBtn').textContent = 'Add Question';
    document.getElementById('cancelEditBtn').style.display = 'none';
}

// BULK IMPORT FUNCTIONS
let bulkPreviewData = [];

function toggleBulkImport() {
    const singleForm = document.getElementById('singleQuestionForm');
    const bulkSection = document.getElementById('bulkImportSection');
    const toggleBtn = document.getElementById('bulkToggleBtn');
    const previewContainer = document.getElementById('bulkPreviewContainer');
    
    if (bulkSection.style.display === 'none') {
        singleForm.style.display = 'none';
        bulkSection.style.display = 'block';
        toggleBtn.textContent = 'Switch to Single Question';
        document.getElementById('questionFormTitle').textContent = 'Bulk Import Questions';
    } else {
        singleForm.style.display = 'block';
        bulkSection.style.display = 'none';
        toggleBtn.textContent = 'Switch to Bulk Import';
        document.getElementById('questionFormTitle').textContent = 'Add New Question';
        previewContainer.style.display = 'none';
        bulkPreviewData = [];
    }
}

function previewBulkImport() {
    const jsonInput = document.getElementById('bulkJsonInput').value.trim();
    const courseId = document.getElementById('bulkImportCourse').value;
    
    if (!courseId) return showAlert('Please select a target course.');
    if (!jsonInput) return showAlert('Please paste your JSON data.');
    
    try {
        const data = JSON.parse(jsonInput);
        if (!Array.isArray(data)) throw new Error('JSON must be an array of questions.');
        
        // Basic validation
        data.forEach((q, i) => {
            if (!q.text) throw new Error(`Question ${i + 1} is missing "text".`);
            if (!q.type) throw new Error(`Question ${i + 1} is missing "type".`);
            
            if (q.type === 'multiple-choice' || q.type === 'multiple-select') {
                if (!q.options || !Array.isArray(q.options)) {
                    throw new Error(`Question ${i + 1} (${q.type}) is missing "options" array.`);
                }
            }
            if (q.correctAnswer === undefined) throw new Error(`Question ${i + 1} is missing "correctAnswer".`);
            
            if (q.type === 'multiple-select' && !Array.isArray(q.correctAnswer)) {
                throw new Error(`Question ${i + 1} (multiple-select) "correctAnswer" must be an array of indices.`);
            }
        });
        
        bulkPreviewData = data;
        renderBulkPreview();
    } catch (error) {
        showAlert('Invalid JSON: ' + error.message, 'Format Error');
    }
}

function renderBulkPreview() {
    const container = document.getElementById('bulkPreviewContainer');
    const tbody = document.getElementById('bulkPreviewTable');
    const countSpan = document.getElementById('previewCount');
    
    tbody.innerHTML = '';
    countSpan.textContent = bulkPreviewData.length;
    
    bulkPreviewData.forEach((q, idx) => {
        const row = document.createElement('tr');
        let correctDisplay = q.correctAnswer;
        
        if (q.type === 'multiple-choice') {
            correctDisplay = q.options[parseInt(q.correctAnswer)] || `Index ${q.correctAnswer}`;
        } else if (q.type === 'multiple-select') {
            const indices = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
            correctDisplay = indices.map(i => q.options[parseInt(i)] || `Index ${i}`).join(', ');
        }
        
        row.innerHTML = `
            <td>${idx + 1}</td>
            <td style="max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${q.text}</td>
            <td>${q.type}</td>
            <td>${correctDisplay}</td>
        `;
        tbody.appendChild(row);
    });
    
    container.style.display = 'block';
    container.scrollIntoView({ behavior: 'smooth' });
}

async function confirmBulkUpload() {
    const courseId = parseInt(document.getElementById('bulkImportCourse').value);
    if (!courseId || bulkPreviewData.length === 0) return;
    
    if (!await showConfirm(`Upload ${bulkPreviewData.length} questions to this course?`)) return;
    
    try {
        let successCount = 0;
        let duplicateCount = 0;
        
        const existingQuestions = await getAllFromStore('questions');
        const courseQuestions = existingQuestions.filter(q => q.courseId === courseId);

        for (const q of bulkPreviewData) {
            const isDuplicate = courseQuestions.some(existing => 
                existing.text.trim().toLowerCase() === q.text.trim().toLowerCase()
            );

            if (isDuplicate) {
                duplicateCount++;
                continue;
            }

            const questionData = {
                courseId: courseId,
                type: q.type,
                text: q.text.trim(),
                options: q.options || (q.type === 'true-false' ? ['True', 'False'] : []),
                correctAnswer: q.correctAnswer,
                createdAt: new Date()
            };
            await addToStore('questions', questionData);
            successCount++;
        }
        
        let message = `Successfully uploaded ${successCount} questions!`;
        if (duplicateCount > 0) {
            message += `\n(${duplicateCount} duplicates were skipped)`;
        }
        
        showAlert(message);
        cancelBulkPreview();
        toggleBulkImport();
        loadQuestionsAdmin();
    } catch (error) {
        showAlert('Error during bulk upload: ' + error.message);
    }
}

function cancelBulkPreview() {
    document.getElementById('bulkPreviewContainer').style.display = 'none';
    bulkPreviewData = [];
}

async function loadQuestionsAdmin() {
    try {
        const questions = await getAllFromStore('questions');
        const courses = await getAllFromStore('courses');
        const courseMap = {};
        courses.forEach(c => courseMap[c.id] = c.name);

        const container = document.getElementById('questionsList');
        container.innerHTML = '';

        if (questions.length === 0) {
            container.innerHTML = '<div style="padding: 40px; text-align: center; color: var(--text-muted); border: 1px dashed var(--border); border-radius: var(--radius);">The question library is empty.</div>';
            return;
        }

        const grouped = {};
        questions.forEach(q => {
            const courseName = courseMap[q.courseId] || 'Unknown Course';
            if (!grouped[courseName]) grouped[courseName] = [];
            grouped[courseName].push(q);
        });

        const courseNames = Object.keys(grouped).sort();

        for (const courseName of courseNames) {
            const typeQuestions = grouped[courseName];
            const courseId = typeQuestions[0].courseId; 
            const sec = document.createElement('div');
            sec.style.marginBottom = '16px';
            sec.className = 'card';
            sec.style.padding = '24px';
            
            sec.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <i data-lucide="folder" size="20" style="color: var(--primary);"></i>
                        <h3 style="margin:0; font-size:16px;">${courseName}</h3>
                        <span class="badge" style="background: var(--primary-light); color: var(--primary);">${typeQuestions.length} Items</span>
                    </div>
                    <button class="btn-secondary" style="padding: 8px 16px;" onclick="toggleCourseQuestions(${courseId})">
                        Manage <i data-lucide="chevron-down"></i>
                    </button>
                </div>
                <div id="course-qs-${courseId}" style="display:none; margin-top:24px; border-top:1px solid var(--border); padding-top:24px;">
                </div>
            `;

            const qsContainer = sec.querySelector(`#course-qs-${courseId}`);

            typeQuestions.forEach(q => {
                const qCard = document.createElement('div');
                qCard.style.padding = '16px';
                qCard.style.marginBottom = '12px';
                qCard.style.borderRadius = 'var(--radius)';
                qCard.style.border = '1px solid var(--border)';
                qCard.style.background = 'var(--gray-50)';
                
                let opts = '';
                if (q.type === 'multiple-choice' || q.type === 'multiple-select') opts = `<p style="margin-bottom:8px; font-size:13px; color: var(--text-muted);"><strong>Options:</strong> ${q.options.join(', ')}</p>`;
                else if (q.type === 'true-false') opts = '<p style="margin-bottom:8px; font-size:13px; color: var(--text-muted);"><strong>Options:</strong> True, False</p>';

                let correctDisplay = q.correctAnswer;
                if (q.type === 'multiple-choice') {
                    correctDisplay = q.options[parseInt(q.correctAnswer)] || 'Error';
                } else if (q.type === 'multiple-select') {
                    correctDisplay = q.correctAnswer.map(idx => q.options[idx]).join(', ');
                }

                qCard.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
                        <div style="font-weight:500; font-size:14px; flex:1;">${q.text}</div>
                        <span class="badge" style="font-size:10px;">${q.type.toUpperCase()}</span>
                    </div>
                    ${opts}
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <p style="font-size:13px;"><strong>Key:</strong> <span style="color:var(--success);">${correctDisplay}</span></p>
                        <div style="display:flex; gap:8px;">
                            <button class="btn-secondary" style="padding: 4px 8px;" onclick="editQuestion(${q.id})"><i data-lucide="edit-3" size="14"></i></button>
                            <button class="btn-secondary" style="padding: 4px 8px; color: var(--danger);" onclick="deleteQuestion(${q.id})"><i data-lucide="trash" size="14"></i></button>
                        </div>
                    </div>
                `;
                qsContainer.appendChild(qCard);
            });
            container.appendChild(sec);
        }
        if (window.lucide) lucide.createIcons();
    } catch (error) {
        showAlert('Error loading questions: ' + error.message);
    }
}

function toggleCourseQuestions(courseId) {
    const container = document.getElementById(`course-qs-${courseId}`);
    const isHidden = container.style.display === 'none';
    
    // Optional: Hide all other open containers first (Accordion style)
    // document.querySelectorAll('[id^="course-qs-"]').forEach(c => c.style.display = 'none');
    
    container.style.display = isHidden ? 'block' : 'none';
    
    if (isHidden) {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

async function deleteQuestion(questionId) {
    if (!await showConfirm('Delete this question?')) return;
    try {
        await deleteFromStore('questions', questionId);
        loadQuestionsAdmin();
    } catch (error) {
        showAlert('Error deleting question: ' + error.message);
    }
}

// ADMIN FUNCTIONS - Students
async function loadStudentsAdmin() {
    try {
        const results = await getAllFromStore('results');
        
        const totalExams = results.length;
        const avgScore = totalExams > 0 ? (results.reduce((sum, r) => sum + ((r.score/r.totalQuestions)*100), 0) / totalExams).toFixed(1) : 0;
        const uniqueStudents = new Set(results.map(r => r.indexNumber)).size;

        document.getElementById('statsContainer').innerHTML = `
            <div class="stat-card"><span class="label">Total Assessments</span><div class="value">${totalExams}</div></div>
            <div class="stat-card"><span class="label">Enrolled Students</span><div class="value">${uniqueStudents}</div></div>
            <div class="stat-card"><span class="label">Average Performance</span><div class="value">${avgScore}%</div></div>
        `;

        filterScores();
    } catch (error) {
        showAlert('Error loading student data: ' + error.message);
    }
}

async function filterScores() {
    try {
        const results = await getAllFromStore('results');
        const courses = await getAllFromStore('courses');
        const courseMap = {};
        courses.forEach(c => courseMap[c.id] = c.name);

        const filterValue = document.getElementById('courseFilter').value;
        let filtered = results;
        if (filterValue) filtered = results.filter(r => r.courseId === parseInt(filterValue));

        const tbody = document.getElementById('scoresTable');
        tbody.innerHTML = '';

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="padding: 40px; text-align: center; color: var(--text-muted);">No records found matching the filter.</td></tr>';
            return;
        }

        filtered.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

        filtered.forEach(result => {
            const date = new Date(result.completedAt).toLocaleDateString('en-GB');
            const percentage = ((result.score / result.totalQuestions) * 100).toFixed(1);
            const row = document.createElement('tr');
            
            let gradeClass = 'badge-success';
            if (parseFloat(percentage) < 50) gradeClass = 'badge-danger';
            
            row.innerHTML = `
                <td>
                    <div style="font-weight: 500;">${result.studentName}</div>
                    <div style="font-size: 12px; color: var(--text-muted);">${result.indexNumber}</div>
                </td>
                <td>${courseMap[result.courseId] || 'Unknown'}</td>
                <td>${result.score}/${result.totalQuestions}</td>
                <td><span class="badge ${gradeClass}">${percentage}%</span></td>
                <td>${date}</td>
                <td><button class="btn-secondary" style="padding: 6px 10px;" onclick="viewResultDetails(${result.id})"><i data-lucide="eye" size="14"></i></button></td>
            `;
            tbody.appendChild(row);
        });
        if (window.lucide) lucide.createIcons();
    } catch (error) {
        showAlert('Error filtering scores: ' + error.message);
    }
}

async function viewResultDetails(resultId) {
    try {
        const result = await getFromStore('results', resultId);
        const course = await getFromStore('courses', result.courseId);
        const percentage = ((result.score / result.totalQuestions) * 100).toFixed(1);
        
        const details = `
            <strong>Student:</strong> ${result.studentName} (${result.indexNumber})<br>
            <strong>Course:</strong> ${course.name}<br>
            <strong>Score:</strong> ${result.score}/${result.totalQuestions} (${percentage}%)<br>
            <strong>Date:</strong> ${new Date(result.completedAt).toLocaleString()}
        `;
        showAlert(details, 'Exam Result Details');
    } catch (error) {
        showAlert('Error loading details: ' + error.message);
    }
}

// EXPORT FUNCTIONS
async function exportToExcel() {
    try {
        const results = await getAllFromStore('results');
        const courses = await getAllFromStore('courses');
        const courseMap = {};
        courses.forEach(c => courseMap[c.id] = c.name);

        if (results.length === 0) return showAlert('No results to export.');

        const filterValue = document.getElementById('courseFilter').value;
        let dataToExport = results;
        if (filterValue) {
            dataToExport = results.filter(r => r.courseId === parseInt(filterValue));
        }

        if (dataToExport.length === 0) return showAlert('No results match the current filter.');

        // Format data for Excel
        const excelData = dataToExport.map(r => ({
            'Student Name': r.studentName,
            'Index Number': r.indexNumber,
            'Course': courseMap[r.courseId] || 'Unknown',
            'Score': r.score,
            'Total Questions': r.totalQuestions,
            'Percentage': ((r.score / r.totalQuestions) * 100).toFixed(1) + '%',
            'Date': new Date(r.completedAt).toLocaleDateString() + ' ' + new Date(r.completedAt).toLocaleTimeString()
        }));

        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Student Scores");

        // Download
        const fileName = `Student_Scores_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(workbook, fileName);
    } catch (error) {
        showAlert('Error exporting to Excel: ' + error.message);
    }
}

async function exportToPDF() {
    try {
        const { jsPDF } = window.jspdf;
        const results = await getAllFromStore('results');
        const courses = await getAllFromStore('courses');
        const courseMap = {};
        courses.forEach(c => courseMap[c.id] = c.name);

        if (results.length === 0) return showAlert('No results to export.');

        const filterValue = document.getElementById('courseFilter').value;
        let dataToExport = results;
        if (filterValue) {
            dataToExport = results.filter(r => r.courseId === parseInt(filterValue));
        }

        if (dataToExport.length === 0) return showAlert('No results match the current filter.');

        const doc = new jsPDF();
        
        // Add Title
        doc.setFontSize(20);
        doc.setTextColor(37, 99, 235); // var(--primary) #2563eb
        doc.text('Student Performance Report', 14, 22);
        
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139); // var(--gray-500)
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
        if (filterValue) {
            doc.text(`Filter: ${courseMap[filterValue]}`, 14, 35);
        }

        // Table Data
        const tableColumn = ["Student", "Course", "Score", "%", "Date"];
        const tableRows = dataToExport.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)).map(r => [
            `${r.studentName}\n(${r.indexNumber})`,
            courseMap[r.courseId] || 'Unknown',
            `${r.score}/${r.totalQuestions}`,
            `${((r.score / r.totalQuestions) * 100).toFixed(1)}%`,
            new Date(r.completedAt).toLocaleDateString()
        ]);

        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 40,
            theme: 'grid',
            headStyles: { fillColor: [37, 99, 235], textColor: 255 },
            styles: { fontSize: 9, cellPadding: 4 },
            columnStyles: {
                0: { cellWidth: 50 },
                1: { cellWidth: 60 }
            }
        });

        // Download
        const fileName = `Student_Scores_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);
    } catch (error) {
        showAlert('Error exporting to PDF: ' + error.message);
    }
}

// STUDENT FUNCTIONS
let currentCourseId = null;
let currentQuestionIndex = 0;
let currentQuestions = [];
let studentAnswers = {};
let examTimerInterval = null;
let secondsRemaining = 0;

async function loadCoursesStudent() {
    try {
        const courses = await getAllFromStore('courses');
        const coursesList = document.getElementById('coursesList');
        coursesList.innerHTML = '';

        if (courses.length === 0) {
            coursesList.innerHTML = '<div style="grid-column: 1/-1; padding: 60px; text-align: center; color: var(--text-muted); border: 1px dashed var(--border); border-radius: var(--radius);">No courses are currently available for examination.</div>';
            return;
        }

        courses.forEach(course => {
            const card = document.createElement('div');
            card.className = 'course-card';
            card.onclick = () => startExam(course.id);
            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                    <h3>${course.name}</h3>
                    <i data-lucide="book" style="color: var(--primary);"></i>
                </div>
                <p>${course.description || 'Access examination materials for this course.'}</p>
                <div style="margin-top:auto; display: flex; align-items: center; justify-content: space-between;">
                    <span style="font-size: 12px; color: var(--text-muted); font-weight: 500;">
                        <i data-lucide="help-circle" size="14" style="vertical-align: text-bottom;"></i> ${course.questionCount || 10} Questions
                    </span>
                    <button class="btn-primary" style="padding: 8px 16px;">Start <i data-lucide="play" size="14"></i></button>
                </div>
            `;
            coursesList.appendChild(card);
        });
        if (window.lucide) lucide.createIcons();
    } catch (error) {
        showAlert('Error loading courses: ' + error.message);
    }
}

async function startExam(courseId) {
    try {
        const questions = await getAllFromStore('questions');
        const courseQuestions = questions.filter(q => q.courseId === courseId);
        const course = await getFromStore('courses', courseId);

        if (courseQuestions.length === 0) {
            showAlert('No questions available for this course yet.');
            return;
        }

        currentCourseId = courseId;
        
        // Randomly pick N questions
        const qtyToPick = course.questionCount || 10;
        currentQuestions = courseQuestions
            .sort(() => Math.random() - 0.5) // Shuffle
            .slice(0, qtyToPick); // Pick N
            
        currentQuestionIndex = 0;
        studentAnswers = {};

        document.getElementById('coursesView').style.display = 'none';
        document.getElementById('examView').style.display = 'block';
        document.getElementById('resultView').style.display = 'none';
        document.getElementById('currentCourseName').textContent = course.name;

        startTimer(3 * 60); // 3 minutes
        displayQuestion();
    } catch (error) {
        showAlert('Error starting exam: ' + error.message);
    }
}

function displayQuestion() {
    if (currentQuestionIndex >= currentQuestions.length) return;

    const question = currentQuestions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / currentQuestions.length) * 100;
    document.getElementById('progressFill').style.width = progress + '%';

    const display = document.getElementById('questionDisplay');
    display.innerHTML = `
        <div class="question-number">Question ${currentQuestionIndex + 1} / ${currentQuestions.length}</div>
        <div class="question-text">${question.text}</div>
    `;

    if (question.type === 'multiple-choice' || question.type === 'multiple-select') {
        const isMultiple = question.type === 'multiple-select';
        const optionsHtml = question.options.map((option, idx) => `
            <label class="option-label" onclick="selectOption('${isMultiple ? 'ms' : 'mc'}-${idx}')">
                <input type="${isMultiple ? 'checkbox' : 'radio'}" name="answer" value="${idx}" id="${isMultiple ? 'ms' : 'mc'}-${idx}">
                <span>${option}</span>
            </label>
        `).join('');
        display.innerHTML += `<div class="options">${optionsHtml}</div>`;
    } else if (question.type === 'true-false') {
        const optionsHtml = ['True', 'False'].map((option, idx) => `
            <label class="option-label" onclick="selectOption('tf-${idx}')">
                <input type="radio" name="answer" value="${option}" id="tf-${idx}">
                <span>${option}</span>
            </label>
        `).join('');
        display.innerHTML += `<div class="options">${optionsHtml}</div>`;
    } else if (question.type === 'short-answer') {
        display.innerHTML += `<div style="margin-top: 24px;"><input type="text" style="width:100%; border-width: 2px;" id="sa-answer" placeholder="Type your answer here..." onkeyup="updateShortAnswer()"></div>`;
    }

    // Toggle button visibility
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');
    if (currentQuestionIndex === currentQuestions.length - 1) {
        if(nextBtn) nextBtn.style.display = 'none';
        if(submitBtn) submitBtn.style.display = 'inline-flex';
    } else {
        if(nextBtn) nextBtn.style.display = 'inline-flex';
        if(submitBtn) submitBtn.style.display = 'none';
    }

    if (studentAnswers[currentQuestionIndex] !== undefined) {
        const savedAnswer = studentAnswers[currentQuestionIndex];
        if (question.type === 'multiple-choice' || question.type === 'true-false') {
            const radio = document.querySelector(`input[value="${savedAnswer}"]`);
            if (radio) radio.checked = true;
        } else if (question.type === 'multiple-select') {
            const savedArr = Array.isArray(savedAnswer) ? savedAnswer : [savedAnswer];
            savedArr.forEach(val => {
                const cb = document.querySelector(`input[value="${val}"]`);
                if (cb) cb.checked = true;
            });
        } else if (question.type === 'short-answer') {
            document.getElementById('sa-answer').value = savedAnswer;
        }
    }
}

function selectOption(id) {
    const input = document.getElementById(id);
    if(input) {
        if (input.type === 'radio') {
            input.checked = true;
            studentAnswers[currentQuestionIndex] = input.value;
        } else {
            // checkbox - the browser already toggled it if the click was on the input or label
            // We just need to make sure we sync the state
            updateMultipleSelectAnswers();
        }
    }
}

function updateMultipleSelectAnswers() {
    const checked = Array.from(document.querySelectorAll('input[name="answer"]:checked')).map(cb => cb.value);
    studentAnswers[currentQuestionIndex] = checked;
}

function updateShortAnswer() {
    const answer = document.getElementById('sa-answer').value;
    studentAnswers[currentQuestionIndex] = answer;
}

function nextQuestion() {
    const question = currentQuestions[currentQuestionIndex];
    
    if (question.type === 'multiple-choice' || question.type === 'true-false') {
        const selected = document.querySelector('input[name="answer"]:checked');
        if (!selected) return showAlert('Please select an answer');
        studentAnswers[currentQuestionIndex] = selected.value;
    } else if (question.type === 'multiple-select') {
        const selected = Array.from(document.querySelectorAll('input[name="answer"]:checked')).map(cb => cb.value);
        if (selected.length === 0) return showAlert('Please select at least one answer');
        studentAnswers[currentQuestionIndex] = selected;
    } else if (question.type === 'short-answer') {
        const answer = document.getElementById('sa-answer')?.value.trim();
        if (!answer) return showAlert('Please enter an answer');
        studentAnswers[currentQuestionIndex] = answer;
    }

    if (currentQuestionIndex < currentQuestions.length - 1) {
        currentQuestionIndex++;
        displayQuestion();
    } else {
        showAlert('You are at the last question. Click "Submit Exam" to finish.');
    }
}

async function submitExam(isAuto = false) {
    // Explicitly check for auto-submit flag
    const forced = (isAuto === true);
    
    // Attempt to save the current answer if something is provided
    const question = currentQuestions[currentQuestionIndex];
    if (question) {
        if (question.type === 'multiple-choice' || question.type === 'true-false') {
            const selected = document.querySelector('input[name="answer"]:checked');
            if (selected) {
                studentAnswers[currentQuestionIndex] = selected.value;
            } else if (!forced) {
                return showAlert('Please answer before submitting');
            }
        } else if (question.type === 'multiple-select') {
            const selected = Array.from(document.querySelectorAll('input[name="answer"]:checked')).map(cb => cb.value);
            if (selected.length > 0) {
                studentAnswers[currentQuestionIndex] = selected;
            } else if (!forced) {
                return showAlert('Please answer before submitting');
            }
        } else if (question.type === 'short-answer') {
            const answer = document.getElementById('sa-answer')?.value.trim();
            if (answer) {
                studentAnswers[currentQuestionIndex] = answer;
            } else if (!forced) {
                return showAlert('Please answer before submitting');
            }
        }
    }

    try {
        let score = 0;
        let reviewHtml = '';

        currentQuestions.forEach((q, idx) => {
            const studentAnswer = studentAnswers[idx];
            let isCorrect = false;

            if (q.type === 'multiple-choice') {
                isCorrect = parseInt(studentAnswer) === parseInt(q.correctAnswer);
            } else if (q.type === 'multiple-select') {
                const studentArr = (Array.isArray(studentAnswer) ? studentAnswer : [studentAnswer]).map(v => parseInt(v)).sort();
                const correctArr = (Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(v => parseInt(v)).sort();
                isCorrect = studentArr.length === correctArr.length && studentArr.every((v, i) => v === correctArr[i]);
            } else if (q.type === 'true-false') {
                isCorrect = studentAnswer === q.correctAnswer;
            } else if (q.type === 'short-answer') {
                const accepted = q.correctAnswer.split(',').map(a => a.trim().toLowerCase());
                isCorrect = accepted.includes(studentAnswer.toLowerCase());
            }

            if (isCorrect) score++;

            let answerDisplay = studentAnswer;
            if (q.type === 'multiple-choice') {
                answerDisplay = q.options[parseInt(studentAnswer)] || 'Not answered';
            } else if (q.type === 'multiple-select') {
                answerDisplay = (Array.isArray(studentAnswer) ? studentAnswer : [studentAnswer]).map(idx => q.options[parseInt(idx)]).join(', ');
            }

            const correctAnswerDisplay = (q.type === 'multiple-choice' || q.type === 'multiple-select') 
                ? (Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(idx => q.options[parseInt(idx)]).join(', ') 
                : q.correctAnswer;

            reviewHtml += `
                <div class="review-item ${isCorrect ? 'correct' : 'incorrect'}">
                    <div style="font-weight:500; margin-bottom:10px;">${q.text}</div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:14px;">
                        <div><span style="color:var(--gray-500);">Your Answer:</span> <br>${answerDisplay}</div>
                        <div><span style="color:var(--gray-500);">Correct Answer:</span> <br>${correctAnswerDisplay}</div>
                    </div>
                </div>
            `;
        });

        const result = {
            studentName: currentUser.name,
            indexNumber: currentUser.indexNumber,
            courseId: currentCourseId,
            score: score,
            totalQuestions: currentQuestions.length,
            completedAt: new Date(),
            answers: studentAnswers
        };

        await addToStore('results', result);

        stopTimer();

        const percentage = ((score / currentQuestions.length) * 100).toFixed(1);
        document.getElementById('finalScore').textContent = `${score}/${currentQuestions.length}`;
        document.getElementById('percentageScore').textContent = `${percentage}%`;
        
        // Review content is intentionally not populated as requested
        const reviewEl = document.getElementById('reviewContent');
        if (reviewEl) reviewEl.innerHTML = '';

        document.getElementById('examView').style.display = 'none';
        document.getElementById('resultView').style.display = 'block';
    } catch (error) {
        showAlert('Error submitting exam: ' + error.message);
    }
}

function startTimer(durationSeconds) {
    stopTimer(); // Clear any existing
    secondsRemaining = durationSeconds;
    updateTimerDisplay();
    
    examTimerInterval = setInterval(() => {
        secondsRemaining--;
        updateTimerDisplay();
        
        if (secondsRemaining <= 0) {
            stopTimer();
            // Force submission immediately without blocking
            submitExam(true);
            showAlert('Time is up! Your exam has been submitted automatically.', 'Time Expired');
        }
    }, 1000);
}

function stopTimer() {
    if (examTimerInterval) {
        clearInterval(examTimerInterval);
        examTimerInterval = null;
    }
}

function updateTimerDisplay() {
    const minutes = Math.floor(secondsRemaining / 60);
    const seconds = secondsRemaining % 60;
    const display = document.getElementById('examTimer');
    if (display) {
        display.textContent = `Time Remaining: ${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Visual warning when less than 30 seconds
        if (secondsRemaining <= 30) {
            display.style.color = '#ef4444'; // Bright red
            display.style.animation = 'pulse 1s infinite';
        } else {
            display.style.color = 'var(--danger)';
            display.style.animation = 'none';
        }
    }
}

async function backToCoursesStudent() {
    if (document.getElementById('examView').style.display === 'block') {
        if (!await showConfirm('Are you sure you want to exit? Your progress will be lost.')) return;
        stopTimer();
    }
    document.getElementById('coursesView').style.display = 'block';
    document.getElementById('examView').style.display = 'none';
    document.getElementById('resultView').style.display = 'none';
    currentCourseId = null;
    currentQuestionIndex = 0;
    currentQuestions = [];
    studentAnswers = {};
    loadCoursesStudent();
}

// Export/Import/Clear
function openBackupModal() {
    document.getElementById('backupModal').style.display = 'flex';
}

function closeBackupModal() {
    document.getElementById('backupModal').style.display = 'none';
}

async function exportData() {
    try {
        const includeCourses = document.getElementById('backupCourses').checked;
        const includeQuestions = document.getElementById('backupQuestions').checked;
        const includeResults = document.getElementById('backupResults').checked;

        if (!includeCourses && !includeQuestions && !includeResults) {
            return showAlert('Please select at least one data type to backup.');
        }

        const data = { exportedAt: new Date() };
        let fileSuffix = '';

        if (includeCourses) {
            data.courses = await getAllFromStore('courses');
            fileSuffix += '_courses';
        }
        if (includeQuestions) {
            data.questions = await getAllFromStore('questions');
            fileSuffix += '_questions';
        }
        if (includeResults) {
            data.results = await getAllFromStore('results');
            fileSuffix += '_results';
        }

        if (includeCourses && includeQuestions && includeResults) {
            fileSuffix = '_full_backup';
        }

        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `exam_data${fileSuffix}_${new Date().getTime()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        closeBackupModal();
        showAlert('Backup created and downloading...');
    } catch (error) {
        showAlert('Error exporting data: ' + error.message);
    }
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
        try {
            const file = e.target.files[0];
            const text = await file.text();
            const data = JSON.parse(text);

            if (!data.courses && !data.questions && !data.results) {
                return showAlert('Invalid export file: No recognized data types found.');
            }

            if (!await showConfirm('Restoring data will clear your current database. Proceed?')) return;

            if (data.courses) await clearStore('courses');
            if (data.questions) await clearStore('questions');
            if (data.results) await clearStore('results');

            const courseIdMap = {};

            // 1. Restore Courses and build ID map
            if (data.courses) {
                for (const course of data.courses) {
                    const oldId = course.id;
                    delete course.id;
                    const newId = await addToStore('courses', course);
                    courseIdMap[oldId] = newId;
                }
            }

            // 2. Restore Questions with mapped courseId
            if (data.questions) {
                for (const question of data.questions) {
                    delete question.id;
                    // If we didn't restore courses in this backup, use original courseId
                    // Otherwise, use the mapped ID
                    if (data.courses && courseIdMap[question.courseId]) {
                        question.courseId = courseIdMap[question.courseId];
                    }
                    await addToStore('questions', question);
                }
            }

            // 3. Restore Results with mapped courseId
            if (data.results) {
                for (const result of data.results) {
                    delete result.id;
                    if (data.courses && courseIdMap[result.courseId]) {
                        result.courseId = courseIdMap[result.courseId];
                    }
                    await addToStore('results', result);
                }
            }

            showAlert('Data restored successfully!');
            setTimeout(() => location.reload(), 1500);
        } catch (error) {
            showAlert('Error importing: ' + error.message);
        }
    };
    input.click();
}

async function clearAllData() {
    if (!await showConfirm('WARNING: This will delete ALL data (courses, questions, and results). This cannot be undone!')) return;
    try {
        await clearStore('courses');
        await clearStore('questions');
        await clearStore('results');
        showAlert('All data has been cleared.');
        setTimeout(() => location.reload(), 1500);
    } catch (error) {
        showAlert('Error clearing data: ' + error.message);
    }
}

let logoClicks = 0;
let logoClickTimer = null;

document.addEventListener('DOMContentLoaded', () => {
    const logo = document.getElementById('appLogo');
    if(logo) {
        logo.addEventListener('click', (e) => {
            // Prevent default reload if we're doing the secret click
            logoClicks++;
            clearTimeout(logoClickTimer);
            
            if(logoClicks >= 5) {
                e.preventDefault();
                logoClicks = 0;
                window.location.hash = '#admin-login';
            } else {
                logoClickTimer = setTimeout(() => {
                    logoClicks = 0;
                }, 1500);
            }
        });
    }
    if (window.lucide) lucide.createIcons();
});

// Initialize
initDB().then(() => {
    handleRouting();
    updateQuestionCoursesDropdown();
});
