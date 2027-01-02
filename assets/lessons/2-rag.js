// Section 2: Knowledge and RAG
COURSE.push({
  id: 'rag-line',
  name: 'Knowledge and RAG',
  blurb: 'Let the agent answer from your own documents.',
  color: 'blue',
  lessons: [
    {
      id: 'embeddings',
      title: 'Embeddings and vector queries',
      tag: 'toEmbeddings, the AsVector cast and whereVectorSimilarTo for semantic search.',
      docs: 'embeddings',
      videos: [{ yt: 'YsoljfwizTI' }],
      laracasts: [7],
      what: `<p>Normal search matches words. "My package arrived broken" won't find an article titled "Returns for damaged items", because they share no words.</p>
<p>An <strong>embedding</strong> turns text into a long list of numbers that captures its meaning. Similar meanings get similar numbers. Picture a map where related ideas sit close together: search becomes "find what's nearest".</p>
<p><strong>RAG</strong> (retrieval-augmented generation) uses this to stop made-up answers. You find the closest articles, give them to the model, and it answers from those.</p>`,
      how: [
        ['Embed your articles', 'Turn each one into numbers once, and store them in a <code>vector</code> column.'],
        ['Embed the question', 'The user\'s words are turned into numbers the same way.'],
        ['Find the nearest', 'The database compares the numbers and returns the closest articles.'],
        ['Answer from them', 'The model reads those articles and replies.']
      ],
      code: [
        { file: 'database/migrations/create_articles_table.php', frag: true, src: String.raw`public function up(): void
{
    Schema::ensureVectorExtensionExists();

    Schema::create('articles', function (Blueprint $table) {
        $table->id();
        $table->string('title');
        $table->text('content');
        $table->vector('embedding', dimensions: 1536)->index();
        $table->timestamps();
    });
}`, about: 'Creates the articles table. The vector column holds 1,536 numbers per article, which must match the dimensions you ask for later.', out: { for: 'After php artisan migrate', text: String.raw`INFO  Running migrations.

2026_12_28_000000_create_articles_table ... 38.15ms DONE` } },
        { file: 'app/Models/Article.php', src: String.raw`<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\AsVector;
use Illuminate\Database\Eloquent\Model;

class Article extends Model
{
    protected $fillable = ['title', 'content', 'embedding'];

    protected function casts(): array
    {
        return ['embedding' => AsVector::class];
    }
}`, about: 'AsVector turns the stored value into a normal PHP list of numbers, and back again when you save.', in: { for: 'The text those numbers stand for', text: String.raw`Damaged items can be returned within 30 days.` }, out: { for: '$article->embedding, which is a list of 1,536 numbers', text: String.raw`[0.0132, -0.0274, 0.0051, 0.0418, ...]` } },
        { file: 'Store articles with embeddings', note: 'One request handles the whole batch.', src: String.raw`use App\Models\Article;
use Laravel\Ai\Embeddings;

$articles = [
    ['title' => 'Returns', 'content' => 'Damaged items can be returned within 30 days.'],
    ['title' => 'Shipping', 'content' => 'Orders ship in two working days.'],
];

$vectors = Embeddings::for(array_column($articles, 'content'))
    ->dimensions(1536)
    ->generate()
    ->embeddings;

foreach ($articles as $i => $article) {
    Article::create([...$article, 'embedding' => $vectors[$i]]);
}`, in: { for: 'Two articles', text: String.raw`Returns:  Damaged items can be returned within 30 days.
Shipping: Orders ship in two working days.` }, out: { for: 'The articles table', text: String.raw`id  title     content                                        embedding
1   Returns   Damaged items can be returned within 30 days.  [0.0132, -0.0274, ...]
2   Shipping  Orders ship in two working days.               [-0.0087, 0.0195, ...]` } },
        { file: 'Search by meaning', note: 'Pass plain text and Laravel embeds it for you.', src: String.raw`$matches = Article::query()
    ->whereVectorSimilarTo('embedding', 'my package arrived broken', minSimilarity: 0.4)
    ->limit(3)
    ->get();`, about: 'minSimilarity goes from 0 to 1. A higher number means stricter matches.', in: { text: String.raw`my package arrived broken` }, out: { for: '$matches->pluck(\'title\'). It finds the right article, even though "broken" is not in it.', text: String.raw`["Returns"]` } },
        { file: 'Give the search to your agent', note: 'This turns search into RAG.', frag: true, src: String.raw`public function tools(): iterable
{
    return [
        SimilaritySearch::usingModel(
            model: Article::class,
            column: 'embedding',
            minSimilarity: 0.4,
            limit: 5,
        )->withDescription('Search our help articles for shop policies.'),
    ];
}`, in: { for: 'A customer\'s message', text: String.raw`My package arrived broken. What can I do?` }, out: { for: 'What the tool gives the agent, and the reply it writes from it', text: String.raw`Relevant results found. They are listed below in order of relevance:

[
    {
        "id": 1,
        "title": "Returns",
        "content": "Damaged items can be returned within 30 days.",
        "created_at": "2026-12-28T02:15:00.000000Z",
        "updated_at": "2026-12-28T02:15:00.000000Z"
    }
]

Agent: Sorry your package arrived broken! You can return it within 30 days.` } }
      ],
      tips: [
{ name: 'New in 1.7.0: embeddings through Laravel Cloud', text: String.raw`<p>Laravel Cloud, the hosting service from the Laravel team, can now make embeddings too. You use one Laravel Cloud key instead of a separate key for OpenAI or another provider. The rest of your code stays the same.</p>
<p>Watch the size. Laravel Cloud's default model gives <strong>1,024</strong> numbers, and the samples above use 1,536. Use 1,024 in the migration and everywhere you embed.</p>`, code: [
  { file: '.env', lang: 'bash', src: String.raw`LARAVEL_CLOUD_MODEL_GATEWAY_API_KEY=your-key-here`, about: 'The key for the model gateway in your Laravel Cloud account. First run composer update laravel/ai, then check that composer show laravel/ai says 1.7.0 or newer.', out: { for: 'If the key is missing or wrong', text: String.raw`InvalidApiKeyException: Missing or invalid API key for AI provider [laravel-cloud].` } },
  { file: 'Try it on one text', src: String.raw`use Laravel\Ai\Embeddings;
use Laravel\Ai\Enums\Lab;

$response = Embeddings::for(['Damaged items can be returned within 30 days.'])
    ->dimensions(1024)
    ->generate(Lab::LaravelCloud);

$response->embeddings[0];
$response->meta->model;`, in: { text: String.raw`Damaged items can be returned within 30 days.` }, out: { text: String.raw`embeddings[0]  [0.0213, -0.0148, 0.0067, ...]   (1,024 numbers)
model          "amazon/nova-2-multimodal-embeddings"` } },
  { file: 'config/ai.php', skip: true, note: 'Use it everywhere, searches included.', src: String.raw`'default_for_embeddings' => 'laravel-cloud',`, about: 'whereVectorSimilarTo() uses this default when you pass plain text. Switching an existing app? Change the column to 1024 and embed every article again.', in: { for: 'A search', text: String.raw`my package arrived broken` }, out: { for: 'Which provider turns it into numbers', text: String.raw`Before:  openai
After:   laravel-cloud` } }] },
{ name: 'Use one embedding model for everything', text: String.raw`<p>Each model has its own way of turning meaning into numbers. Comparing numbers from two models is like comparing a distance in miles with a price in pesos: you get a result, but it means nothing. Set the model once in config, and both your articles and your searches use it.</p>`, code: [
  { file: 'config/ai.php', skip: true, note: 'Inside providers, under openai.', src: String.raw`'openai' => [
    'driver' => 'openai',
    'key' => env('OPENAI_API_KEY'),
    'models' => [
        'embeddings' => ['default' => 'text-embedding-3-small'],
    ],
],`, about: 'If you change this later, embed every article again.', in: { for: 'A search after changing the model but not the articles', text: String.raw`my package arrived broken` }, out: { for: 'The titles found', text: String.raw`Same model:       ["Returns"]
Different model:  ["Gift cards"], or nothing at all` } }] },
{ name: 'Match the dimensions', text: String.raw`<p>Dimensions is how many numbers each embedding has. The column has a fixed size, so a list of another length can't be saved. Use the same number in the migration and when you embed.</p>`, code: [
  { file: 'The two places that must agree', src: String.raw`// In the migration
$table->vector('embedding', dimensions: 1536)->index();

// When you embed
Embeddings::for([$text])->dimensions(1536)->generate();`, in: { for: 'You ask for 768 numbers, but the column holds 1536', text: String.raw`Embeddings::for([$text])->dimensions(768)->generate();` }, out: { for: 'The PostgreSQL error when you save', text: String.raw`ERROR: expected 1536 dimensions, not 768` } }] },
{ name: 'Split long documents into chunks', text: String.raw`<p>One embedding for a 50-page file is an average of everything in it, so it's close to nothing in particular. Split the text into pieces of a few paragraphs, and give each piece its own row and embedding.</p>`, code: [
  { file: 'Three paragraphs per chunk', src: String.raw`$chunks = collect(preg_split('/\n\s*\n/', trim($manual)))
    ->chunk(3)
    ->map(fn ($paragraphs) => $paragraphs->implode("\n\n"))
    ->values();

$vectors = Embeddings::for($chunks->all())->dimensions(1536)->generate()->embeddings;

foreach ($chunks as $i => $chunk) {
    Article::create([
        'title' => 'Store manual, part '.($i + 1),
        'content' => $chunk,
        'embedding' => $vectors[$i],
    ]);
}`, about: 'The text is split wherever there is a blank line.', in: { for: '$manual has 7 paragraphs', text: String.raw`Returns...   Damaged items...   Refunds...   Shipping...   Tracking...   Gift cards...   Contact...` }, out: { for: 'The new rows', text: String.raw`Store manual, part 1   Returns, Damaged items, Refunds
Store manual, part 2   Shipping, Tracking, Gift cards
Store manual, part 3   Contact` } }] },
{ name: 'Embed again when the text changes', text: String.raw`<p>The numbers describe the old text until you replace them. Let the model do it whenever the content changes, so nobody has to remember.</p>`, code: [
  { file: 'app/Models/Article.php', note: 'Add this method to the model.', src: String.raw`protected static function booted(): void
{
    static::saving(function (Article $article) {
        if ($article->isDirty('content') && ! $article->isDirty('embedding')) {
            $article->embedding = Str::of($article->content)->toEmbeddings(dimensions: 1536);
        }
    });
}`, about: 'The second check skips articles that already come with an embedding, like the batch sample above. This calls the AI while saving, so use a queued job if your editors notice a delay.', in: { text: String.raw`$article->update(['content' => 'Damaged items can be returned within 60 days.']);
$article->update(['title' => 'Returns and refunds']);` }, out: { text: String.raw`New content:  embedded again
New title:    no AI call, because the content is the same` } }] },
{ name: 'Cache embeddings so you don\'t pay twice', text: String.raw`<p>The same text always gives the same meaning, so there's no reason to pay for it again. With caching on, the SDK keeps each result for 30 days. Searches with <code>whereVectorSimilarTo()</code> and plain text are cached already.</p>`, code: [
  { file: 'config/ai.php', skip: true, src: String.raw`'caching' => [
    'embeddings' => [
        'cache' => true, // false by default
        'store' => env('CACHE_STORE', 'database'),
        'individually' => true,
    ],
],`, in: { for: 'The same text, embedded twice', text: String.raw`Orders ship in two working days.
Orders ship in two working days.` }, out: { for: '$response->usage->inputTokens', text: String.raw`First time:   9
Second time:  0   (read from your cache)` } }] }
      ],
      changed: 'If code reads <code>$response->tokens</code> from an embeddings response, use <code>$response->usage->inputTokens</code> now.',
      quiz: [
        { q: 'Why does "arrived broken" match an article about "damaged items"?', a: ['Laravel has a synonym list', 'Their embeddings are close together', 'The database guesses'], c: 1, why: 'Both phrases mean nearly the same thing, so their numbers are similar.' },
        { q: 'You switch embedding models. What must you do?', a: ['Nothing', 'Embed every article again', 'Only add a new index'], c: 1, why: 'Vectors are only comparable when the same model made them.' }
      ],
      task: 'Store five short FAQ articles. Search with words that appear in none of them and see whether the right one comes first.'
    },
    {
      id: 'vector-stores',
      title: 'Files and vector stores',
      tag: 'The AI provider hosts your PDFs and handles the search for you.',
      docs: 'vector-stores',
      videos: [{ yt: 'yRAgwh13GwM' }],
      laracasts: [8],
      what: `<p>In the last lesson you did everything yourself: splitting, embedding, storing, searching. A vector store hands that work to the provider. You upload a PDF, and it becomes searchable.</p>
<p>Two parts work together. A <strong>file</strong> is a document you've uploaded. A <strong>vector store</strong> is a searchable shelf of files. The agent searches the shelf with the <code>FileSearch</code> tool.</p>`,
      how: [
        ['Create a store', 'Do this once and keep its ID.'],
        ['Add files', 'The provider splits and indexes them.'],
        ['Give the agent FileSearch', 'Point it at the store ID.'],
        ['Ask away', 'The provider finds the right passages and the model answers from them.']
      ],
      code: [
        { file: 'app/Console/Commands/BuildKnowledgeBase.php', src: String.raw`<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Laravel\Ai\Files\Document;
use Laravel\Ai\Stores;

class BuildKnowledgeBase extends Command
{
    protected $signature = 'kb:build';

    protected $description = 'Upload policy PDFs to a vector store';

    public function handle(): int
    {
        $store = Stores::create('Support knowledge base');

        foreach (glob(storage_path('app/policies/*.pdf')) as $path) {
            $document = $store->add(
                Document::fromPath($path),
                metadata: ['type' => 'policy'],
            );

            // Save both IDs if you want to update or remove files later.
            $this->line(basename($path)." {$document->id} {$document->fileId}");
        }

        $this->info("Add to .env: AI_STORE_ID={$store->id}");

        return self::SUCCESS;
    }
}`, in: { for: 'Two files in storage/app/policies', text: String.raw`returns.pdf
shipping.pdf` }, out: { for: 'After php artisan kb:build. OpenAI uses the same ID for the document and the file.', text: String.raw`returns.pdf file-abc123 file-abc123
shipping.pdf file-def456 file-def456
Add to .env: AI_STORE_ID=vs_xyz789` } },
        { file: 'config/services.php', skip: true, src: String.raw`'ai_store' => ['id' => env('AI_STORE_ID')],`, about: 'Lets your code read the store\'s ID from .env.', in: { for: 'In .env', text: String.raw`AI_STORE_ID=vs_xyz789` }, out: { for: 'Check it in php artisan tinker', text: String.raw`> config('services.ai_store.id')
= "vs_xyz789"` } },
        { file: 'app/Ai/Agents/PolicyAgent.php', src: String.raw`<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;
use Laravel\Ai\Providers\Tools\FileSearch;

class PolicyAgent implements Agent, HasTools
{
    use Promptable;

    public function instructions(): string
    {
        return 'Answer policy questions from the documents. If they do not cover it, say so.';
    }

    public function tools(): iterable
    {
        return [
            new FileSearch(
                stores: [config('services.ai_store.id')],
                where: ['type' => 'policy'],
            ),
        ];
    }
}`, in: { for: 'Two questions', text: String.raw`1. How long do I have to return a damaged item?
2. Do you match prices from other shops?` }, out: { for: 'The first is in the documents, but the second is not', text: String.raw`1. You have 30 days from delivery to return a damaged item.
2. The policy documents don't cover price matching.` } },
        { file: 'Just one document?', note: 'Skip the store and attach the file.', src: String.raw`use App\Ai\Agents\SupportAgent;
use Laravel\Ai\Files\Document;

$response = (new SupportAgent)->prompt(
    'Summarize this invoice.',
    attachments: [Document::fromStorage('invoices/1042.pdf')],
);`, in: { text: String.raw`Message: Summarize this invoice.
File:    invoices/1042.pdf (one blue ceramic mug, 45.00, paid December 26)` }, out: { for: 'echo $response', text: String.raw`Invoice 1042 is for one blue ceramic mug at 45.00, paid on December 26.` } }
      ],
      table: {
        head: ['Question', 'Your own database', 'Provider vector store'],
        rows: [
          ['Best for', 'Short articles, app data', 'Long PDFs and manuals'],
          ['Who splits and indexes', 'You', 'The provider'],
          ['Control over results', 'Full', 'Metadata filters only'],
          ['Switching provider', 'Easier', 'Upload everything again']
        ]
      },
      tips: [
{ name: 'Use the provider that holds the store', text: String.raw`<p>A store lives on one company's servers, so only that company can search it. Set the provider on the agent, so a change to your default doesn't break it. <code>FileSearch</code> works with OpenAI, Azure, Gemini and xAI.</p>`, code: [
  { file: 'app/Ai/Agents/PolicyAgent.php', src: String.raw`use Laravel\Ai\Attributes\Provider;
use Laravel\Ai\Enums\Lab;

#[Provider(Lab::OpenAI)]
class PolicyAgent implements Agent, HasTools
{
    // ...
}`, in: { for: 'The store is on OpenAI, and someone changes the default provider to Anthropic', text: String.raw`How long do I have to return a damaged item?` }, out: { text: String.raw`With the attribute:     OpenAI answers from your documents
Without the attribute:  Anthropic answers without searching, and your log says:
  AI provider [anthropic] skipped provider tools it does not support: [FileSearch].` } }] },
{ name: 'Delete the file as well as its place in the store', text: String.raw`<p>Removing a file from a store only takes it off the shelf. The file itself stays in the provider's storage, where it may cost money and may hold private data. Pass <code>deleteFile: true</code> to remove both.</p>`, code: [
  { file: 'Remove an old policy', src: String.raw`use Laravel\Ai\Stores;

$store = Stores::get(config('services.ai_store.id'));

$store->remove('file-abc123', deleteFile: true);`, in: { for: 'The ID that kb:build printed for returns.pdf', text: String.raw`file-abc123` }, out: { for: 'Where the file still exists', text: String.raw`                         In the store   In provider storage
remove(id)               no             yes
with deleteFile: true    no             no` } }] },
{ name: 'Watch the tokens', text: String.raw`<p>The passages found in your files are sent to the model as input, and you pay for them. A short question can cost many times more than a normal one. Print the usage for a few real questions before you go live.</p>`, code: [
  { file: 'Compare two agents', src: String.raw`$question = 'How long do I have to return a damaged item?';

foreach ([new SupportAgent, new PolicyAgent] as $agent) {
    $usage = $agent->prompt($question)->usage;

    echo class_basename($agent).": {$usage->inputTokens}\n";
}`, in: { text: String.raw`How long do I have to return a damaged item?` }, out: { for: 'Example input tokens. Your numbers depend on your files.', text: String.raw`SupportAgent: 120
PolicyAgent: 6840` } }] },
{ name: 'Keep customers\' files apart', text: String.raw`<p>If several customers share a store, a search looks through everyone's files. Label each file with its owner when you add it, then filter by that label. Take the ID from the signed-in user, never from the message.</p>`, code: [
  { file: 'Label, then filter', src: String.raw`// When you upload
$store->add(
    Document::fromStorage('contracts/ana.pdf'),
    metadata: ['customer_id' => $customer->id],
);

// In the agent's tools()
new FileSearch(
    stores: [config('services.ai_store.id')],
    where: ['customer_id' => $this->user->id],
);`, about: 'Forgetting the filter shows everything, so for very private files a separate store for each customer is safer.', in: { for: 'Ben asks, and the store also holds Ana\'s contract', text: String.raw`What does my contract say about ending early?` }, out: { text: String.raw`Without where:  may quote Ana's contract
With where:     searches Ben's files only` } }] }
      ],
      changed: 'Adding a file to a Gemini store now waits until it\'s ready, which can take minutes. Do it in a queued job.',
      quiz: [
        { q: 'You have a 300-page manual and little time. Which should you pick?', a: ['Your own vector column', 'A provider vector store', 'Paste it into the instructions'], c: 1, why: 'The provider handles the splitting, embedding and search for you.' },
        { q: 'Your store is on OpenAI and the agent fails over to Anthropic. What breaks?', a: ['Nothing', 'File search', 'The instructions'], c: 1, why: 'The store lives with OpenAI, and Anthropic isn\'t on the FileSearch list.' }
      ],
      task: 'Upload one PDF you know well. Ask a question whose answer is deep inside it, then one it doesn\'t cover.'
    },
    {
      id: 'reranking',
      title: 'Reranking',
      tag: 'Re-sorts search results by relevance, including directly on Laravel collections.',
      docs: 'reranking',
      videos: [{ yt: 'zIMBaJntO-c', at: 1760, note: 'Your guide lists no video for this one, but this talk has a "Reranking and semantic search" chapter. It starts there.' }],
      what: `<p>Vector search is fast but rough. It finds twenty articles that are probably related, not always in the best order.</p>
<p>A reranker is a second, more careful reader. It compares each result with the question and gives it a score, so the best ones come first.</p>
<p>It's like hiring. Search skims 1,000 resumes and picks 20. Reranking interviews those 20 and picks 3.</p>`,
      how: [
        ['Search wide', 'Get about 20 to 50 rough matches from your database.'],
        ['Send them with the question', 'The reranking model reads them together.'],
        ['Each gets a score', 'A higher score means a better match.'],
        ['Keep the top few', 'Pass only the best to your agent.']
      ],
      code: [
        { file: 'Rerank a collection', note: 'The easiest way, right on Eloquent results.', src: String.raw`use App\Models\Article;
use Laravel\Ai\Enums\Lab;

$question = 'my package arrived broken';

$best = Article::query()
    ->whereVectorSimilarTo('embedding', $question, minSimilarity: 0.3)
    ->limit(30)
    ->get()
    ->rerank(
        by: ['title', 'content'],
        query: $question,
        limit: 3,
        provider: Lab::Cohere,
    );`, about: 'The search finds 30 articles quickly. Reranking then reads them more carefully and keeps the best three.', in: { for: 'The question, and the titles in the order the search found them', text: String.raw`Question: my package arrived broken
Titles:   Shipping, Returns, Damaged items, Gift cards, ... (30 articles)` }, out: { for: '$best->pluck(\'title\')', text: String.raw`["Damaged items", "Returns", "Shipping"]` } },
        { file: 'Rerank plain text', src: String.raw`use Laravel\Ai\Reranking;

$response = Reranking::of([
    'Django is a Python web framework.',
    'Laravel is a PHP web application framework.',
    'React is a JavaScript library.',
])->limit(2)->rerank('PHP frameworks');

$response->first()->document; // the Laravel line
$response->first()->score;    // how good the match is
$response->first()->index;    // its place in the original list`, in: { text: String.raw`Query: PHP frameworks

0. Django is a Python web framework.
1. Laravel is a PHP web application framework.
2. React is a JavaScript library.` }, out: { text: String.raw`$response->first()->document  "Laravel is a PHP web application framework."
$response->first()->score     0.98
$response->first()->index     1    (counting starts at 0)` } },
        { file: 'Use it inside an agent', note: 'Search wide, rerank, then return the best three.', frag: true, src: String.raw`public function tools(): iterable
{
    return [
        new SimilaritySearch(using: function (string $query) {
            return Article::query()
                ->whereVectorSimilarTo('embedding', $query, minSimilarity: 0.3)
                ->limit(30)
                ->get()
                ->rerank(['title', 'content'], $query, limit: 3);
        }),
    ];
}`, in: { for: 'What the agent searches for', text: String.raw`{"query": "broken package"}` }, out: { for: 'What the agent gets back (shortened)', text: String.raw`Relevant results found. They are listed below in order of relevance:

[
    { "id": 7, "title": "Damaged items", ... },
    { "id": 1, "title": "Returns", ... },
    { "id": 2, "title": "Shipping", ... }
]` } }
      ],
      tips: [
{ name: 'Add a key for a reranking provider', text: String.raw`<p>OpenAI and Anthropic don't offer reranking in the SDK. You need Cohere, Jina, VoyageAI, Bedrock or OpenRouter. The default is Cohere, so this is often a second account and a second bill.</p>`, code: [
  { file: '.env', lang: 'bash', src: String.raw`COHERE_API_KEY=`, about: 'Paste the key after the = sign. To use another provider, change default_for_reranking in config/ai.php.', in: { for: 'With a made-up key', text: String.raw`COHERE_API_KEY=your-key-goes-here` }, out: { for: 'If you pass provider: \'openai\' to rerank()', text: String.raw`LogicException: Provider [Laravel\Ai\Providers\OpenAiProvider] does not support reranking.` } }] },
{ name: 'Check that search finds the right article at all', text: String.raw`<p>Reranking only re-sorts what you give it. If the right article is number 42 and you pass the top 30, it's already gone. When results are bad, find its place first.</p>`, code: [
  { file: 'Where is the right article?', src: String.raw`$place = Article::query()
    ->whereVectorSimilarTo('embedding', 'my package arrived broken', minSimilarity: 0.1)
    ->limit(200)
    ->pluck('id')
    ->search(7); // the ID of the article you expect

echo $place === false ? 'Not found' : 'Place '.($place + 1);`, about: 'The low minSimilarity lets weak matches in, so you can see how far down the article is.', in: { for: 'Three possible results', text: String.raw`Place 12
Place 42
Not found` }, out: { for: 'What to do', text: String.raw`Place 12:   in your top 30, so reranking can move it up
Place 42:   raise limit(30) to limit(50)
Not found:  rewrite or split the article, then embed it again` } }] },
{ name: 'Skip it if your results are already good', text: String.raw`<p>Reranking adds a network call, a wait and a cost to every search. Compare the top three with and without it for ten real questions. If they rarely change, leave it out.</p>`, code: [
  { file: 'Before and after', src: String.raw`$found = Article::query()
    ->whereVectorSimilarTo('embedding', $question, minSimilarity: 0.3)
    ->limit(30)
    ->get();

dump($found->take(3)->pluck('title')->all());
dump($found->rerank(['title', 'content'], $question, limit: 3)->pluck('title')->all());`, in: { for: '$question, for two searches', text: String.raw`1. how do gift cards work
2. my package arrived broken` }, out: { text: String.raw`1. before: Gift cards, Returns, Shipping
   after:  Gift cards, Returns, Shipping          no change, not needed

2. before: Shipping, Returns, Damaged items
   after:  Damaged items, Returns, Shipping       better, worth it` } }] }
      ],
      quiz: [
        { q: 'Why not rerank every article and skip vector search?', a: ['Reranking can\'t read text', 'It would be slow and costly for a large set', 'The results would be the same'], c: 1, why: 'Careful reading doesn\'t scale. Search narrows the list first.' },
        { q: 'The right article is number 80 in your search, and you rerank the top 30. What happens?', a: ['It moves to first place', 'It never appears', 'It becomes number 30'], c: 1, why: 'The reranker only sees what you pass to it.' }
      ],
      task: 'Print your top ten results before and after reranking for one question. Did the best one move up?'
    }
  ]
});
