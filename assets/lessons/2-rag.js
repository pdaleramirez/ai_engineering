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
        'Use the same embedding model for articles and questions. Numbers from different models can\'t be compared.',
        'The column\'s <code>dimensions</code> must match the model\'s output.',
        'Split long documents into chunks of a few paragraphs. One vector for a 50-page file is too blurry to be useful.',
        'Re-embed an article whenever its text changes.',
        'Turn on embedding caching in <code>config/ai.php</code> so you don\'t pay twice for the same text.'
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
        'The agent must use the same provider that hosts the store. <code>FileSearch</code> works with OpenAI, Azure, Gemini and xAI.',
        'Removing a file from a store leaves it in the provider\'s storage. Pass <code>deleteFile: true</code> to delete both.',
        'File search uses a lot of tokens. Watch your usage before going live.',
        'With several customers, use metadata filters or separate stores so nobody sees another customer\'s files.'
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
        'Reranking needs its own provider: Cohere, Jina, VoyageAI, Bedrock or OpenRouter. The default is Cohere, so add <code>COHERE_API_KEY</code>.',
        'It can\'t find what search missed. If the right article isn\'t in the first 30, reranking won\'t help.',
        'It adds one more network call. Skip it if your top results are already good.'
      ],
      quiz: [
        { q: 'Why not rerank every article and skip vector search?', a: ['Reranking can\'t read text', 'It would be slow and costly for a large set', 'The results would be the same'], c: 1, why: 'Careful reading doesn\'t scale. Search narrows the list first.' },
        { q: 'The right article is number 80 in your search, and you rerank the top 30. What happens?', a: ['It moves to first place', 'It never appears', 'It becomes number 30'], c: 1, why: 'The reranker only sees what you pass to it.' }
      ],
      task: 'Print your top ten results before and after reranking for one question. Did the best one move up?'
    }
  ]
});
