// The course list. Each section file adds itself to this.
const COURSE = [];

// "Before you start": not a feature, so it isn't counted in the progress.
const SETUP = {
  id: 'setup',
  title: 'Set up your project',
  tag: 'Install the SDK, add a key and get a first reply.',
  docs: 'installation',
  videos: [{ yt: 'l-UQI-Wy10o', at: 27, until: 131, note: 'Starts at the project setup part.' }],
  what: `<p>The Laravel AI SDK is an official package that lets your app talk to AI providers such as OpenAI, Anthropic and Gemini in one consistent way. You do this setup once, and every lesson builds on it.</p>
<p>The samples all belong to one app: a support desk for an online shop. By the last lesson it can look up orders, search policies, stream replies and survive a provider outage.</p>`,
  how: [
    ['Install the package', 'Composer adds <code>laravel/ai</code> to your app.'],
    ['Publish and migrate', 'You get <code>config/ai.php</code> and the tables that store conversations.'],
    ['Add an API key', 'You need one provider to begin. The key stays in <code>.env</code>.'],
    ['Say hello', 'Send a prompt from Tinker to check that it all works.']
  ],
  code: [
    { file: 'Terminal', lang: 'bash', src: String.raw`laravel new support-desk
cd support-desk
composer require laravel/ai
php artisan vendor:publish --provider="Laravel\Ai\AiServiceProvider"
php artisan migrate`, about: 'Creates a new Laravel app called support-desk, adds the AI SDK, copies its settings to config/ai.php and creates the tables that store conversations.', out: { for: 'The last command ends like this', text: String.raw`INFO  Running migrations.

2026_01_11_000001_create_agent_conversations_table ... 12.40ms DONE` } },
    { file: '.env', lang: 'bash', note: 'Add the key for each provider you plan to use.', src: String.raw`OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=`, about: 'Paste each key right after the = sign. You only need keys for the providers you use. Never put this file in Git.', in: { for: 'With a made-up key', text: String.raw`OPENAI_API_KEY=sk-your-key-goes-here` } },
    { file: 'config/ai.php', note: 'Each kind of task has its own default provider.', src: String.raw`'default' => 'openai',
'default_for_images' => 'gemini',
'default_for_audio' => 'openai',
'default_for_transcription' => 'openai',
'default_for_embeddings' => 'openai',
'default_for_reranking' => 'cohere',
'default_for_classification' => 'typesafe',`, about: 'Laravel uses these when your code doesn\'t name a provider. To make Anthropic answer by default, change \'default\' to \'anthropic\'.', out: { for: 'Check it in php artisan tinker', text: String.raw`> config('ai.default')
= "openai"

> config('ai.default_for_images')
= "gemini"` }, skip: true },
    { file: 'php artisan tinker', note: 'Your first reply.', src: String.raw`use function Laravel\Ai\agent;

echo agent(instructions: 'You are a cheerful assistant.')->prompt('Say hello in Tagalog.');`, in: { text: String.raw`Instructions: You are a cheerful assistant.
Message:      Say hello in Tagalog.` }, out: { text: String.raw`Kumusta! Magandang araw sa iyo!` } }
  ],
  tips: [
    'Samples that show only a method leave out the <code>use</code> lines above the class. Your editor can add them for you.',
    'Never commit your <code>.env</code> file. Anyone with the key can spend your money.',
    'Set a monthly spending limit in your provider\'s dashboard before you experiment.',
    'The RAG lessons need PostgreSQL with pgvector, or MariaDB 11.7 or newer. The other lessons work with SQLite.'
  ],
  quiz: [
    { q: 'You only have an Anthropic key. What should you change?', a: ['Nothing, it is detected for you', 'Set \'default\' to \'anthropic\' in config/ai.php', 'Reinstall the package'], c: 1, why: 'The default text provider is OpenAI until you change it. Images, audio and embeddings have their own defaults and need a provider that supports them.' }
  ],
  task: 'Get a reply in Tinker before you go on. If it fails, check the key first, then the default provider.'
};
