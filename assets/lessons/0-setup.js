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
{ name: 'Add the missing use lines', text: String.raw`<p>To stay short, samples that show only one method leave out the <code>use</code> lines at the top of the file. Without them PHP looks for the class in the wrong place and says it doesn't exist. Your editor can usually add them: look for "Import class".</p>`, code: [
  { file: 'app/Http/Controllers/TicketController.php', note: 'The lines a method-only sample leaves out.', src: String.raw`<?php

namespace App\Http\Controllers;

use App\Ai\Agents\TicketClassifier;
use App\Models\Ticket;
use Illuminate\Http\Request;`, about: 'Add one use line for each class the method mentions.', out: { for: 'The error you get without the TicketClassifier line', text: String.raw`Class "App\Http\Controllers\TicketClassifier" not found` } }] },
{ name: 'Never commit your .env file', text: String.raw`<p>Anyone who has your key can spend your money. New Laravel apps already tell Git to ignore <code>.env</code>, but check before your first push.</p><p>If a key ever reaches GitHub, deleting the file isn't enough, because it stays in the history. Revoke the key in your provider's dashboard and make a new one.</p>`, code: [
  { file: 'Terminal', lang: 'bash', src: String.raw`git check-ignore .env`, about: 'Asks Git whether it ignores this file.', out: { text: String.raw`Safe:      .env
Not safe:  (prints nothing, so add .env to your .gitignore file)` } }] },
{ name: 'Set a spending limit before you experiment', text: String.raw`<p>A small mistake can repeat a paid call many times. Set a monthly limit or a prepaid balance in your provider's dashboard, so the worst case is a stopped app and not a big bill.</p><p>For example, say one call costs $0.01:</p>
<div class="scroll"><table><thead><tr><th>What happens</th><th>Calls</th><th>Cost</th></tr></thead><tbody>
<tr><td>You test by hand for an hour</td><td>50</td><td>$0.50</td></tr>
<tr><td>A loop runs over 20,000 rows by mistake</td><td>20,000</td><td>$200</td></tr>
<tr><td>The same loop, with a $10 limit</td><td>1,000, then errors</td><td>$10</td></tr>
</tbody></table></div>`, code: [] },
{ name: 'Check your database before the RAG lessons', text: String.raw`<p>Searching by meaning needs PostgreSQL with the pgvector extension, or MariaDB 11.7 or newer. Every other lesson works with SQLite, which new Laravel apps use by default, so you can switch later.</p>`, code: [
  { file: 'php artisan tinker', src: String.raw`DB::connection()->getDriverName();`, about: 'Shows which database your app uses now.', out: { for: 'What it prints, and what that means for the RAG lessons', text: String.raw`"pgsql"    ready, once pgvector is installed
"mariadb"  ready, if the version is 11.7 or newer
"sqlite"   not supported. Searching fails with:
           Vector distance queries are only supported by Postgres and MariaDB.` } }] }
  ],
  quiz: [
    { q: 'You only have an Anthropic key. What should you change?', a: ['Nothing, it is detected for you', 'Set \'default\' to \'anthropic\' in config/ai.php', 'Reinstall the package'], c: 1, why: 'The default text provider is OpenAI until you change it. Images, audio and embeddings have their own defaults and need a provider that supports them.' }
  ],
  task: 'Get a reply in Tinker before you go on. If it fails, check the key first, then the default provider.'
};
