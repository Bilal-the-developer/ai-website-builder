const archiver = require('archiver');
const { v4: uuidv4 } = require('uuid');
const { readDb, writeDb } = require('./storage');

function buildFallbackSite(prompt) {
  const safePrompt = prompt || 'A modern business website';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safePrompt}</title>
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; font-family: Inter, system-ui, sans-serif; background: #0f172a; color: #e2e8f0; }
    .hero { min-height: 100vh; display: grid; place-items: center; padding: 2rem; }
    .card { max-width: 760px; background: #111827; border: 1px solid #334155; border-radius: 18px; padding: 2rem; }
    h1 { font-size: clamp(2rem, 5vw, 3.5rem); margin-bottom: 1rem; }
    p { line-height: 1.7; color: #cbd5e1; }
    .pill { display: inline-block; margin-top: 1rem; background: #1d4ed8; padding: .4rem .9rem; border-radius: 9999px; font-size: .9rem; }
  </style>
</head>
<body>
  <main class="hero">
    <section class="card">
      <h1>${safePrompt}</h1>
      <p>This website was generated with the local fallback engine because no external AI API key was configured. Add OPENAI_API_KEY in your environment to get AI-generated outputs.</p>
      <span class="pill">AI Website Builder</span>
    </section>
  </main>
</body>
</html>`;

  return {
    html,
    css: '/* Styles are embedded in HTML fallback output */',
    js: '// JavaScript not required for fallback output',
  };
}

async function generateWithAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return buildFallbackSite(prompt);
  }

  const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        {
          role: 'system',
          content:
            'You are a senior web designer and frontend engineer. Generate one complete website based on user prompt. Return only valid JSON with keys: html, css, js. Make it responsive and modern.',
        },
        {
          role: 'user',
          content: `Prompt: ${prompt}`,
        },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI request failed with status ${response.status}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;

  if (!text) {
    throw new Error('AI response was empty.');
  }

  const parsed = JSON.parse(text);

  return {
    html: parsed.html || '<h1>Empty AI HTML output</h1>',
    css: parsed.css || '',
    js: parsed.js || '',
  };
}

async function generateWebsite(req, res) {
  try {
    const { prompt, userId } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const generated = await generateWithAI(prompt);
    const projectId = uuidv4();

    const db = readDb();
    db.projects.unshift({
      id: projectId,
      userId: userId || 'anonymous',
      prompt,
      ...generated,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);

    return res.status(200).json({
      message: 'Website generated successfully.',
      projectId,
      ...generated,
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to generate website.',
      details: error.message,
    });
  }
}

function listProjects(req, res) {
  const { userId } = req.query;
  const db = readDb();

  const projects = db.projects
    .filter((project) => !userId || project.userId === userId)
    .map((project) => ({
      id: project.id,
      userId: project.userId,
      prompt: project.prompt,
      createdAt: project.createdAt,
    }));

  return res.status(200).json({ projects });
}

function getProject(req, res) {
  const { id } = req.params;
  const db = readDb();

  const project = db.projects.find((storedProject) => storedProject.id === id);

  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  return res.status(200).json({ project });
}

function downloadProject(req, res) {
  const { id } = req.params;
  const db = readDb();

  const project = db.projects.find((storedProject) => storedProject.id === id);

  if (!project) {
    return res.status(404).json({ error: 'Project not found.' });
  }

  res.attachment(`website-${id}.zip`);
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.on('error', (error) => {
    res.status(500).end(error.message);
  });

  archive.pipe(res);

  archive.append(project.html, { name: 'index.html' });
  archive.append(project.css, { name: 'style.css' });
  archive.append(project.js, { name: 'script.js' });

  archive.finalize();
}

module.exports = {
  generateWebsite,
  listProjects,
  getProject,
  downloadProject,
};
