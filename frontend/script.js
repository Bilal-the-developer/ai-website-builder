const authPanel = document.getElementById('authPanel');
const authStatus = document.getElementById('authStatus');
const signupBtn = document.getElementById('signupBtn');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const promptInput = document.getElementById('prompt');
const loadingState = document.getElementById('loading');
const previewFrame = document.getElementById('previewFrame');
const projectsList = document.getElementById('projectsList');

let latestProjectId = null;

function getCurrentUser() {
  const raw = localStorage.getItem('aiwb-user');
  return raw ? JSON.parse(raw) : null;
}

function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem('aiwb-user');
    return;
  }
  localStorage.setItem('aiwb-user', JSON.stringify(user));
}

async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

async function handleSignup() {
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  try {
    const data = await request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setCurrentUser(data.user);
    authStatus.textContent = `Welcome, ${data.user.name}!`;
    refreshAuthView();
    loadProjects();
  } catch (error) {
    authStatus.textContent = error.message;
  }
}

async function handleLogin() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();

  try {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setCurrentUser(data.user);
    authStatus.textContent = `Welcome back, ${data.user.name}!`;
    refreshAuthView();
    loadProjects();
  } catch (error) {
    authStatus.textContent = error.message;
  }
}

function handleLogout() {
  setCurrentUser(null);
  authStatus.textContent = 'Logged out.';
  projectsList.innerHTML = '';
  refreshAuthView();
}

function refreshAuthView() {
  const user = getCurrentUser();
  if (!authPanel) return;

  if (user) {
    authPanel.querySelector('h2').textContent = `Logged in as ${user.name}`;
    authPanel.querySelector('form').classList.add('hidden');
  } else {
    authPanel.querySelector('h2').textContent = 'Login / Signup';
    authPanel.querySelector('form').classList.remove('hidden');
  }
}

function setLoading(isLoading) {
  if (!loadingState) return;
  loadingState.classList.toggle('hidden', !isLoading);
  generateBtn.disabled = isLoading;
}

function renderPreview(html, css, js) {
  if (!previewFrame) return;

  const doc = `
<!DOCTYPE html>
<html>
  <head>
    <style>${css || ''}</style>
  </head>
  <body>
    ${html || ''}
    <script>${js || ''}<' + '/script>
  </body>
</html>`;

  previewFrame.srcdoc = doc;
}

async function handleGenerate() {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    alert('Please describe what website you want to generate.');
    return;
  }

  setLoading(true);

  try {
    const user = getCurrentUser();
    const data = await request('/api/generate', {
      method: 'POST',
      body: JSON.stringify({ prompt, userId: user?.id }),
    });

    latestProjectId = data.projectId;
    downloadBtn.disabled = false;
    renderPreview(data.html, data.css, data.js);
    await loadProjects();
  } catch (error) {
    alert(error.message);
  } finally {
    setLoading(false);
  }
}

function createProjectItem(project) {
  const li = document.createElement('li');
  li.innerHTML = `
    <div>
      <strong>${project.prompt}</strong>
      <div class="muted">${new Date(project.createdAt).toLocaleString()}</div>
    </div>
    <div class="project-actions">
      <button class="btn btn-secondary" data-action="open" data-id="${project.id}">Open</button>
      <button class="btn btn-secondary" data-action="download" data-id="${project.id}">ZIP</button>
    </div>
  `;
  return li;
}

async function loadProjects() {
  if (!projectsList) return;

  const user = getCurrentUser();
  const url = user ? `/api/projects?userId=${encodeURIComponent(user.id)}` : '/api/projects';

  try {
    const data = await request(url);
    projectsList.innerHTML = '';

    if (!data.projects.length) {
      projectsList.innerHTML = '<li class="muted">No projects yet. Generate your first website.</li>';
      return;
    }

    data.projects.forEach((project) => projectsList.appendChild(createProjectItem(project)));
  } catch (error) {
    projectsList.innerHTML = `<li class="muted">${error.message}</li>`;
  }
}

async function openProject(projectId) {
  try {
    const data = await request(`/api/projects/${projectId}`);
    const project = data.project;
    promptInput.value = project.prompt;
    latestProjectId = project.id;
    downloadBtn.disabled = false;
    renderPreview(project.html, project.css, project.js);
  } catch (error) {
    alert(error.message);
  }
}

function downloadProject(projectId) {
  window.open(`/api/projects/${projectId}/download`, '_blank');
}

if (signupBtn) signupBtn.addEventListener('click', handleSignup);
if (loginBtn) loginBtn.addEventListener('click', handleLogin);
if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);
if (generateBtn) generateBtn.addEventListener('click', handleGenerate);
if (downloadBtn) {
  downloadBtn.addEventListener('click', () => {
    if (latestProjectId) downloadProject(latestProjectId);
  });
}

if (projectsList) {
  projectsList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const { action, id } = button.dataset;
    if (action === 'open') openProject(id);
    if (action === 'download') downloadProject(id);
  });
}

refreshAuthView();
loadProjects();
