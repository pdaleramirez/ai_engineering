// Section 1: Agents. Each lesson is plain data; app.js draws it.
// String.raw keeps PHP backslashes as they are.
COURSE.push({
  id: 'agents-line',
  name: 'Agents',
  blurb: 'Build an assistant that answers, acts, remembers and asks permission.',
  color: 'red',
  lessons: [
    {
      id: 'agents',
      title: 'Agents',
      tag: 'A PHP class that holds the instructions, tools and output format. Switch providers without changing the agent code.',
      docs: 'agents',
      videos: [{ yt: 'l-UQI-Wy10o' }],
      what: `<p>An agent is a normal PHP class that describes one AI assistant. It says who the assistant is, what it may do and what its answers look like. You write that once, then call it from a controller, a job or a command.</p>
<p>Think of it as a job description. The AI model is the new hire, and the agent class is the page you hand them on day one.</p>
<p>The class never mentions how OpenAI or Anthropic work, so you can swap the provider and keep your code.</p>
<p><strong>How does it know what to answer?</strong> It has only three things to work with:</p>
<ul><li><strong>Its training.</strong> The model already knows language and general facts, such as that Cebu is in the Philippines.</li>
<li><strong>Your <code>instructions()</code>.</strong> The rules and facts you write for it.</li>
<li><strong>The message in <code>prompt()</code>.</strong> What the user just asked.</li></ul>
<p>It knows nothing about your shop until you tell it. Ask "Do you ship to Cebu?" without giving it your shipping policy, and it can only say it isn't sure, or guess. That's why the sample below puts the shop's facts in the instructions.</p>`,
      how: [
        ['You prompt the agent', 'Your code calls <code>prompt()</code> with the user\'s message.'],
        ['The SDK builds the request', 'It joins your instructions, the message, any history and any tools into the format your provider expects.'],
        ['The provider replies', 'The model writes an answer. If it wants a tool, the SDK runs it and asks again.'],
        ['You get a response object', 'It holds the text, the token usage, and which provider and model answered.']
      ],
      code: [
        { file: 'Terminal', lang: 'bash', src: String.raw`php artisan make:agent SupportAgent`, about: 'SupportAgent is a name you choose. The command creates the file, and you fill in the instructions.', out: { text: String.raw`INFO  Agent [app/Ai/Agents/SupportAgent.php] created successfully.` } },
        { file: 'app/Ai/Agents/SupportAgent.php', note: 'The shop facts are the only shop data this agent has.', src: String.raw`<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;
use Stringable;

class SupportAgent implements Agent
{
    use Promptable;

    public function instructions(): Stringable|string
    {
        return <<<'PROMPT'
        You are a friendly support rep for an online shop.
        Keep answers under four sentences.
        Answer shop questions only from the facts below.
        If the answer is not there, say you are not sure. Never guess.

        Shop facts:
        - We ship anywhere in the Philippines, including Cebu.
        - Delivery takes 3 to 5 working days.
        - Returns are accepted within 30 days.
        PROMPT;
    }
}`, in: { for: 'Two customer messages', text: String.raw`1. How long does delivery take?
2. Do you offer gift wrapping?` }, out: { for: 'Delivery is in the shop facts, but gift wrapping is not', text: String.raw`1. Delivery takes 3 to 5 working days, anywhere in the Philippines.
2. I'm not sure about gift wrapping. Please check with the shop before you order.` } },
        { file: 'routes/web.php', note: 'Try it from the browser. It can answer this because the shipping fact is in its instructions.', src: String.raw`use App\Ai\Agents\SupportAgent;
use Illuminate\Support\Facades\Route;

Route::get('/ask', function () {
    $response = (new SupportAgent)->prompt('Do you ship to Cebu?');

    return [
        'answer' => (string) $response,
        'model' => $response->meta->model,
        'input_tokens' => $response->usage->inputTokens,
    ];
});`, in: { for: 'Open this address in your browser. The message is written in the route.', text: String.raw`http://localhost:8000/ask

Message: Do you ship to Cebu?` }, out: { text: String.raw`{
  "answer": "Yes, we ship to Cebu! Delivery takes 3 to 5 working days.",
  "model": "gpt-6.2-sol",
  "input_tokens": 104
}` } },
        { file: 'Switch provider for one call', src: String.raw`use App\Ai\Agents\SupportAgent;
use Laravel\Ai\Enums\Lab;

$response = (new SupportAgent)->prompt(
    'Do you ship to Cebu?',
    provider: Lab::Anthropic,
    model: 'claude-opus-5-5',
    timeout: 120,
);`, about: 'The extra settings apply to this call only. The next call goes back to your default provider.', in: { text: String.raw`Message:  Do you ship to Cebu?
Provider: Anthropic
Model:    claude-opus-5-5
Timeout:  120 seconds` }, out: { for: 'What $response holds', text: String.raw`$response->text            "Yes, we do! Orders to Cebu arrive in 3 to 5 working days."
$response->meta->provider  "anthropic"
$response->meta->model     "claude-opus-5-5"` } }
      ],
      ways: {
        title: 'Three ways to create an agent',
        intro: 'You always create an agent first, then prompt it. For now, use the first way. The other two are for when you need them.',
        items: [
          { name: 'Use new for an agent you\'ll reuse', text: `<p>You wrote a <code>SupportAgent.php</code> file, and <code>new</code> creates an agent from it. Most of the time, this is all you need.</p>`,
            code: [{ file: 'The normal way', src: String.raw`$response = (new SupportAgent)->prompt('Do you ship to Cebu?');`, in: { text: String.raw`Do you ship to Cebu?` }, out: { for: 'echo $response', text: String.raw`Yes, we ship to Cebu! Delivery takes 3 to 5 working days.` } }] },
          { name: 'Use agent() for one small job', text: `<p>A whole file is too much for a job you do in one place, so write the instructions right where you use them. This is called an <strong>anonymous agent</strong>, because it has no class name.</p>
<p>A class is like a permanent employee with a written job description. <code>agent()</code> is like asking someone for a one-time favor.</p>`,
            code: [{ file: 'No class needed', src: String.raw`use function Laravel\Ai\agent;

$response = agent(instructions: 'Translate the text to Tagalog.')
    ->prompt('Your order has shipped.');

echo $response;`, in: { text: String.raw`Instructions: Translate the text to Tagalog.
Message:      Your order has shipped.` }, out: { text: String.raw`Naipadala na ang iyong order.` } }] },
          { name: 'Use make() when the agent needs another class', text: `<p>Here the shop facts come from a <code>ShopSettings</code> class you wrote, so the agent can't work without one. With <code>new</code> you have to pass it in yourself. With <code>make()</code>, Laravel does it for you.</p>
<p>The part of Laravel that does this is called the <strong>container</strong>. It sees what a constructor asks for, creates it and passes it in. You've probably used it already: when you write <code>store(Request $request)</code> in a controller, the container supplies that <code>$request</code>.</p>`,
            code: [
              { file: 'app/Ai/Agents/SupportAgent.php', note: 'This agent needs a ShopSettings object.', src: String.raw`<?php

namespace App\Ai\Agents;

use App\Services\ShopSettings;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;

class SupportAgent implements Agent
{
    use Promptable;

    public function __construct(private ShopSettings $settings) {}

    public function instructions(): string
    {
        return "You are a support rep. Shop facts: {$this->settings->facts()}";
    }
}`, in: { for: 'The ShopSettings class it needs', text: String.raw`class ShopSettings
{
    public function facts(): string
    {
        return 'We ship anywhere in the Philippines. Delivery takes 3 to 5 working days.';
    }
}` }, out: { for: 'What instructions() returns', text: String.raw`You are a support rep. Shop facts: We ship anywhere in the Philippines. Delivery takes 3 to 5 working days.` } },
              { file: 'Creating it', src: String.raw`new SupportAgent;                    // Error: too few arguments
new SupportAgent(new ShopSettings);  // works, you supply it
SupportAgent::make();                // works, Laravel supplies it

// If the constructor also asks for a user, pass that and Laravel fills in the rest.
SupportAgent::make(user: $user);`, about: '$user is the person chatting, such as auth()->user(). Only pass it if your constructor asks for a user.', out: { for: 'The first line fails with this error. The others each give you a working agent.', text: String.raw`ArgumentCountError: Too few arguments to function App\Ai\Agents\SupportAgent::__construct(), 0 passed and exactly 1 expected` } }
            ] }
        ]
      },
      table: {
        title: 'Where the answers come from',
        head: ['The agent needs', 'How it gets it', 'Lesson'],
        rows: [
          ['A few fixed facts', 'You write them in <code>instructions()</code>', 'This one'],
          ['Live data, such as order 1042', 'It asks your PHP code to look it up', '<a href="#tools">Tools</a>'],
          ['Earlier messages in the chat', 'They are loaded from your database', '<a href="#memory">Conversation memory</a>'],
          ['Many articles or policies', 'It searches them by meaning', '<a href="#embeddings">Embeddings</a>'],
          ['Long PDFs', 'The AI provider searches them', '<a href="#vector-stores">Files and vector stores</a>'],
          ['Current news or courier delays', 'It searches the web', '<a href="#provider-tools">Provider tools</a>']
        ]
      },
      tips: [
        'Put rules in <code>instructions()</code> and the user\'s words in <code>prompt()</code>. Mixing them makes prompt injection easier.'
      ],
      changed: 'If the video prints <code>promptTokens</code> and <code>completionTokens</code>, use <code>inputTokens</code> and <code>outputTokens</code> now.',
      quiz: [
        { q: 'Your instructions don\'t mention gift wrapping, and a customer asks about it. What does the agent know?', a: ['It looks it up in your database', 'Nothing about your shop\'s policy', 'It finds the answer on your website'], c: 1, why: 'It only has its training, your instructions and the message. Tell it to say it isn\'t sure, or it may guess.' },
        { q: 'Where do the assistant\'s standing rules belong?', a: ['In the prompt() text', 'In the instructions() method', 'In config/ai.php'], c: 1, why: 'instructions() becomes the system prompt and applies to every call. prompt() carries just this one message.' },
        { q: 'What must you rewrite to move an agent from OpenAI to Anthropic?', a: ['The whole class', 'The instructions only', 'Nothing in the class'], c: 2, why: 'You change the provider at the call, in an attribute or in config. The agent itself stays the same.' }
      ],
      task: 'Write three facts about a shop you know into the instructions. Ask about one of them, then ask for an order status. The agent can\'t know the second answer, and that gap is why the Tools lesson exists.'
    },
    {
      id: 'structured-output',
      title: 'Structured output',
      tag: 'The agent returns typed JSON that matches your schema instead of free text.',
      docs: 'structured-output',
      videos: [{ yt: 'NTQgDJITaCg' }],
      laracasts: [1],
      what: `<p>By default an agent answers in sentences. People can read that, but your code can't sort, filter or save it reliably.</p>
<p>With structured output you hand the model a form to fill in. You define the fields and allowed values, and you get back an array with exactly those keys.</p>
<p>Use it whenever the next reader of the answer is code: routing tickets, tagging posts, pulling fields out of an email.</p>`,
      how: [
        ['You define a schema', 'The <code>schema()</code> method lists each field, its type and its limits.'],
        ['The SDK sends it along', 'The provider is told to answer only in that shape.'],
        ['The model fills it in', 'An <code>enum</code> field can only hold one of the values you listed.'],
        ['You read it like an array', '<code>$response[\'priority\']</code> is ready to save to the database.']
      ],
      code: [
        { file: 'Terminal', lang: 'bash', src: String.raw`php artisan make:agent TicketClassifier --structured`, about: '--structured adds a schema() method to the new file. That\'s where you describe the answer you want.', out: { text: String.raw`INFO  Agent [app/Ai/Agents/TicketClassifier.php] created successfully.` } },
        { file: 'app/Ai/Agents/TicketClassifier.php', src: String.raw`<?php

namespace App\Ai\Agents;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Promptable;

class TicketClassifier implements Agent, HasStructuredOutput
{
    use Promptable;

    public function instructions(): string
    {
        return 'Classify the support ticket. Judge only what the customer wrote.';
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'category' => $schema->string()
                ->enum(['billing', 'shipping', 'product', 'account'])
                ->required(),
            'priority' => $schema->string()
                ->enum(['low', 'medium', 'high'])
                ->required(),
            'sentiment' => $schema->string()
                ->enum(['happy', 'neutral', 'angry'])
                ->required(),
            'summary' => $schema->string()->required(),
        ];
    }
}`, in: { for: 'A customer\'s ticket', text: String.raw`I was charged twice for order 1042. Fix this today!` }, out: { for: '$result->toArray()', text: String.raw`[
  'category'  => 'billing',
  'priority'  => 'high',
  'sentiment' => 'angry',
  'summary'   => 'Customer was charged twice for order 1042 and wants it fixed today.',
]` } },
        { file: 'app/Http/Controllers/TicketController.php', note: 'Classify, then save.', frag: true, src: String.raw`public function store(Request $request)
{
    $data = $request->validate(['message' => 'required|string|max:5000']);

    $result = (new TicketClassifier)->prompt($data['message']);

    $ticket = Ticket::create([
        'message' => $data['message'],
        'category' => $result['category'],
        'priority' => $result['priority'],
        'sentiment' => $result['sentiment'],
        'summary' => $result['summary'],
    ]);

    return response()->json($ticket, 201);
}`, in: { for: 'What the ticket form sends', text: String.raw`{
  "message": "I was charged twice for order 1042. Fix this today!"
}` }, out: { for: 'The JSON your app sends back, with status 201', text: String.raw`{
  "message": "I was charged twice for order 1042. Fix this today!",
  "category": "billing",
  "priority": "high",
  "sentiment": "angry",
  "summary": "Customer was charged twice for order 1042 and wants it fixed today.",
  "updated_at": "2026-12-28T02:15:00.000000Z",
  "created_at": "2026-12-28T02:15:00.000000Z",
  "id": 1
}` } },
        { file: 'app/Ai/Agents/IssueFinder.php', note: 'A list of objects, for when one message holds many items.', src: String.raw`<?php

namespace App\Ai\Agents;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Promptable;

class IssueFinder implements Agent, HasStructuredOutput
{
    use Promptable;

    public function instructions(): string
    {
        return 'List every separate problem in the message. Severity 1 is minor, 5 is urgent.';
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            // 'issues' is a list, and each item has a title and a severity.
            'issues' => $schema->array()
                ->items($schema->object(fn ($schema) => [
                    'title' => $schema->string()->required(),
                    'severity' => $schema->integer()->min(1)->max(5)->required(),
                ]))
                ->required(),
        ];
    }
}`, in: { for: 'One message with three problems', text: String.raw`The app crashes when I upload a photo. My order total is wrong. Also, your logo looks blurry.` }, out: { for: '$result->toArray(), with one item for each problem', text: String.raw`[
  'issues' => [
    ['title' => 'App crashes on photo upload', 'severity' => 5],
    ['title' => 'Order total is wrong', 'severity' => 4],
    ['title' => 'Logo looks blurry', 'severity' => 1],
  ],
]` } },
        { file: 'Send it a message', note: 'The input is plain text. You loop over the list that comes back.', src: String.raw`use App\Ai\Agents\IssueFinder;

$message = 'The app crashes when I upload a photo. '
    .'My order total is wrong. '
    .'Also, your logo looks blurry.';

$result = (new IssueFinder)->prompt($message);

foreach ($result['issues'] as $issue) {
    echo "{$issue['severity']}: {$issue['title']}\n";
}`, in: { for: 'The value of $message', text: String.raw`The app crashes when I upload a photo. My order total is wrong. Also, your logo looks blurry.` }, out: { text: String.raw`5: App crashes on photo upload
4: Order total is wrong
1: Logo looks blurry` } }
      ],
      ways: {
        title: 'How do you know what shape comes back?',
        intro: 'You decide the shape yourself in <code>schema()</code>, and the model fills it in. So read the agent\'s <code>schema()</code> before you write the code that uses <code>$result</code>.',
        items: [
          { name: 'First, does the agent have a schema?', text: `<p><code>$result</code> and <code>$response</code> are only variable names. What matters is the agent that made them.</p>
<ul><li><strong>No <code>schema()</code></strong>, like <code>SupportAgent</code> in lesson 1: you get plain text. Read <code>$response->text</code>.</li>
<li><strong>Has <code>schema()</code></strong>, like <code>TicketClassifier</code>: you get named fields. Read <code>$result['category']</code>.</li></ul>`, code: [] },
          { name: 'Then match each field to your code', text: `<p><code>array()</code> means you loop. Anything else you read directly.</p>
<div class="scroll"><table><thead><tr><th>In schema()</th><th>What you get</th><th>How you read it</th></tr></thead><tbody>
<tr><td><code>string()</code>, <code>integer()</code> or <code>boolean()</code></td><td>One value</td><td><code>$result['category']</code></td></tr>
<tr><td><code>array()</code> of <code>string()</code></td><td>A simple list</td><td>Loop over <code>$result['tags']</code></td></tr>
<tr><td><code>object()</code></td><td>One group of fields</td><td><code>$result['customer']['name']</code></td></tr>
<tr><td><code>array()</code> of <code>object()</code></td><td>A list of groups, also called a multidimensional array</td><td>Loop over <code>$result['issues']</code>, then read <code>$issue['title']</code></td></tr>
</tbody></table></div>
<p>This agent uses all four shapes, so you can compare them side by side.</p>`,
            code: [
              { file: 'app/Ai/Agents/TicketReader.php', src: String.raw`<?php

namespace App\Ai\Agents;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Promptable;

class TicketReader implements Agent, HasStructuredOutput
{
    use Promptable;

    public function instructions(): string
    {
        return 'Pull the details out of the support ticket. Severity 1 is minor, 5 is urgent.';
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            // One value
            'category' => $schema->string()
                ->enum(['billing', 'shipping', 'product', 'account'])
                ->required(),

            // A simple list
            'tags' => $schema->array()->items($schema->string())->required(),

            // One group of fields
            'customer' => $schema->object(fn ($schema) => [
                'name' => $schema->string()->required(),
                'city' => $schema->string()->required(),
            ])->required(),

            // A list of groups
            'issues' => $schema->array()
                ->items($schema->object(fn ($schema) => [
                    'title' => $schema->string()->required(),
                    'severity' => $schema->integer()->min(1)->max(5)->required(),
                ]))
                ->required(),
        ];
    }
}`, in: { for: 'A customer\'s ticket', text: String.raw`Hi, I'm Ana from Cebu. I was charged twice and the app keeps crashing.` }, out: { for: '$result->toArray()', text: String.raw`[
  'category' => 'billing',
  'tags'     => ['double charge', 'app crash'],
  'customer' => ['name' => 'Ana', 'city' => 'Cebu'],
  'issues'   => [
    ['title' => 'Charged twice', 'severity' => 5],
    ['title' => 'App keeps crashing', 'severity' => 4],
  ],
]` } },
              { file: 'Read each shape', src: String.raw`use App\Ai\Agents\TicketReader;

$message = "Hi, I'm Ana from Cebu. "
    .'I was charged twice and the app keeps crashing.';

$result = (new TicketReader)->prompt($message);

// One value: read it directly.
echo "Category: {$result['category']}\n";

// A simple list: loop, and each item is one value.
foreach ($result['tags'] as $tag) {
    echo "Tag: {$tag}\n";
}

// One group: name the group, then the field.
echo "Customer: {$result['customer']['name']}\n";

// A list of groups: loop, then name the field.
foreach ($result['issues'] as $issue) {
    echo "Issue: {$issue['title']} ({$issue['severity']})\n";
}`, in: { for: 'The value of $message', text: String.raw`Hi, I'm Ana from Cebu. I was charged twice and the app keeps crashing.` }, out: { text: String.raw`Category: billing
Tag: double charge
Tag: app crash
Customer: Ana
Issue: Charged twice (5)
Issue: App keeps crashing (4)` } }
            ] },
          { name: 'Still not sure? Print it', text: `<p>While you're building, <code>dd()</code> shows you exactly what came back, then stops the page. Remove it when you're done.</p>`,
            code: [{ file: 'Look inside the result', src: String.raw`dd($result->toArray());`, about: 'For an agent without a schema, use dd($response->text) instead.', in: { for: 'The $result from TicketReader above', text: String.raw`Hi, I'm Ana from Cebu. I was charged twice and the app keeps crashing.` }, out: { for: 'array:2 means a list or group with 2 items', text: String.raw`array:4 [
  "category" => "billing"
  "tags" => array:2 [
    0 => "double charge"
    1 => "app crash"
  ]
  "customer" => array:2 [
    "name" => "Ana"
    "city" => "Cebu"
  ]
  "issues" => array:2 [
    0 => array:2 [
      "title" => "Charged twice"
      "severity" => 5
    ]
    1 => array:2 [
      "title" => "App keeps crashing"
      "severity" => 4
    ]
  ]
]` } }] }
        ]
      },
      tips: [
        'Loop over a list inside the result, such as <code>$result[\'issues\']</code>. Don\'t loop over <code>$result</code> itself, because it\'s an object that only reads like an array.',
        'An empty list is safe, because the loop just doesn\'t run. For a field without <code>required()</code>, add a fallback: <code>$result[\'tags\'] ?? []</code>.',
        'Prefer <code>enum()</code> over a free string. "billing" stays "billing" and never becomes "Billing issue".',
        'The right shape doesn\'t mean the right answer. The model can still pick the wrong category.',
        'Only need a yes/no or a pick-one? The Classification lesson is a lighter tool for that.'
      ],
      quiz: [
        { q: 'Why use enum() on the category field?', a: ['It makes the call cheaper', 'It limits the answer to values your code knows', 'It turns the result into a PHP enum'], c: 1, why: 'Your code can then match on fixed values instead of guessing what wording the model chose.' },
        { q: 'How do you read a field from the response?', a: ['json_decode((string) $response)', '$response[\'category\']', '$response->text->category'], c: 1, why: 'A structured response can be used like an array.' }
      ],
      task: 'Add a boolean field called <code>needs_human</code> to the schema. Send an angry message and a calm one, and compare the results.'
    },
    {
      id: 'tools',
      title: 'Tools',
      tag: 'Let the agent call your PHP code, such as database lookups and APIs.',
      docs: 'tools',
      videos: [{ yt: 'O_OSZrarQlg' }],
      laracasts: [6],
      what: `<p>A model knows nothing about your database. Ask it about order 1042 and it may make up a confident, wrong answer. A tool fixes that by giving it a PHP method it can ask you to run.</p>
<p>The model never runs your code itself. It replies with "please call <code>LookupOrder</code> with id 1042". The SDK runs your method and hands the result back.</p>
<p>Think of a waiter and a kitchen. The model takes the order and passes a slip through the window. Your code does the cooking.</p>`,
      how: [
        ['You describe the tool', 'The name, description and schema tell the model what it does and what it needs.'],
        ['The model asks for it', 'It decides a tool would help and sends the arguments.'],
        ['The SDK runs handle()', 'Your PHP runs in your app, with your models and your rules.'],
        ['The model uses the result', 'It reads what you returned, then answers or calls another tool. Each round trip is one step.']
      ],
      code: [
        { file: 'Terminal', lang: 'bash', src: String.raw`php artisan make:tool LookupOrder`, about: 'LookupOrder is a name you choose. Pick one that says what the tool does, because the model sees it.', out: { text: String.raw`INFO  Tool [app/Ai/Tools/LookupOrder.php] created successfully.` } },
        { file: 'app/Ai/Tools/LookupOrder.php', src: String.raw`<?php

namespace App\Ai\Tools;

use App\Models\User;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class LookupOrder implements Tool
{
    public function __construct(private User $user) {}

    public function description(): Stringable|string
    {
        return 'Get the status, total and ship date of one of the customer\'s orders.';
    }

    public function handle(Request $request): Stringable|string
    {
        // Only search this customer's orders.
        $order = $this->user->orders()->find($request['order_id']);

        if (! $order) {
            return 'No order with that number was found for this customer.';
        }

        return json_encode($order->only(['id', 'status', 'total', 'shipped_at']));
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'order_id' => $schema->integer()->min(1)->required(),
        ];
    }
}`, about: 'You never call this yourself. The model reads the customer\'s message, fills in order_id and asks Laravel to run the tool.', in: { for: 'What the model fills in, for two different messages', text: String.raw`{"order_id": 1042}
{"order_id": 9999}` }, out: { for: 'What handle() returns to the model', text: String.raw`Order 1042, which is theirs:
{"id":1042,"status":"shipped","total":"45.00","shipped_at":"2026-12-26T02:15:00.000000Z"}

Order 9999, which is not:
No order with that number was found for this customer.` } },
        { file: 'app/Ai/Agents/SupportAgent.php', note: 'Give the tool to the agent and cap the steps.', src: String.raw`<?php

namespace App\Ai\Agents;

use App\Ai\Tools\LookupOrder;
use App\Models\User;
use Laravel\Ai\Attributes\MaxSteps;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;

#[MaxSteps(5)]
class SupportAgent implements Agent, HasTools
{
    use Promptable;

    public function __construct(private User $user) {}

    public function instructions(): string
    {
        return 'You are a support rep. Look up the order before answering any order question.';
    }

    public function tools(): iterable
    {
        return [
            new LookupOrder($this->user),
        ];
    }
}`, in: { text: String.raw`(new SupportAgent($user))->prompt('Where is order 1042?');` }, out: { for: 'What happens, step by step', text: String.raw`1. The model asks for a tool:  LookupOrder {"order_id": 1042}
2. Your tool answers:          {"id":1042,"status":"shipped","total":"45.00", ...}
3. The model replies:          Order 1042 shipped on December 26, so it's on its way to you.` } }
      ],
      tips: [
        { name: 'Say what the tool returns and when to use it', text: `<p>The model never sees the code inside <code>handle()</code>. It picks a tool from its name, description and schema alone. If the description is vague, it may skip the tool and guess, or call the wrong one.</p>
<div class="scroll"><table><thead><tr><th>Description</th><th>What the model can tell from it</th></tr></thead><tbody>
<tr><td>"Get order data."</td><td>Almost nothing. Which data? For one order or all of them?</td></tr>
<tr><td>"Get the status, total and ship date of one order. Use it when the customer gives an order number."</td><td>What comes back, and when to call it.</td></tr>
</tbody></table></div>
<p>You can describe each argument too. That helps the model fill it in correctly.</p>`,
          code: [
            { file: 'app/Ai/Tools/LookupOrder.php', note: 'Only the two methods that change.', src: String.raw`public function description(): Stringable|string
{
    return 'Get the status, total and ship date of one order. '
        .'Use it when the customer gives an order number.';
}

public function schema(JsonSchema $schema): array
{
    return [
        'order_id' => $schema->integer()
            ->min(1)
            ->description('The order number, digits only. For "#1042" send 1042.')
            ->required(),
    ];
}`, in: { for: 'What three customers type', text: String.raw`Where is my order #1042?
Has 1042 shipped yet?
Do you sell gift cards?` }, out: { for: 'What the model is likely to do', text: String.raw`Where is my order #1042?   calls LookupOrder {"order_id": 1042}
Has 1042 shipped yet?      calls LookupOrder {"order_id": 1042}
Do you sell gift cards?    no tool call, because no order number was given` } }
          ] },
        { name: 'Never trust the arguments', text: `<p>The model fills in <code>order_id</code> from whatever the customer typed. A customer can type someone else's order number, so treat the arguments like form input from a stranger.</p>
<p>Say Ana is signed in and order 1043 belongs to Ben. Ana asks, "Where is order 1043?" Only the query inside your tool protects Ben.</p>`,
          code: [
            { file: 'Unsafe: searches every order', src: String.raw`$order = Order::find($request['order_id']);`, in: { for: 'Ana asks about Ben\'s order', text: String.raw`{"order_id": 1043}` }, out: { for: 'Ana sees Ben\'s order', text: String.raw`{"id":1043,"status":"pending","total":"310.00","shipped_at":null}` } },
            { file: 'Safe: searches only her orders', src: String.raw`$order = $this->user->orders()->find($request['order_id']);

if (! $order) {
    return 'No order with that number was found for this customer.';
}`, about: '$this->user is the signed-in user you passed to the tool. Never make user_id an argument, because then the model, and so the customer, could choose whose orders to read.', in: { for: 'The same request', text: String.raw`{"order_id": 1043}` }, out: { text: String.raw`No order with that number was found for this customer.` } }
          ] },
        { name: 'Validate, so the model can fix its own mistakes', text: `<p>The schema asks for the right shape, but a model can still send a bad value. Call <code>$request->validate()</code> with normal Laravel rules. If a rule fails, the SDK sends the error message to the model, which can correct the value and call the tool again.</p>`,
          code: [
            { file: 'app/Ai/Tools/LookupOrder.php', note: 'The start of handle().', src: String.raw`public function handle(Request $request): Stringable|string
{
    $data = $request->validate([
        'order_id' => 'required|integer|min:1',
    ]);

    $order = $this->user->orders()->find($data['order_id']);

    // ...the rest stays the same
}`, in: { for: 'A bad value from the model', text: String.raw`{"order_id": 0}` }, out: { for: 'What the model gets back', text: String.raw`The order id field must be at least 1.` } }
          ] },
        { name: 'Set MaxSteps, and know what happens at the limit', text: `<p>Each reply from the model is one step, and you pay for every step. <code>MaxSteps</code> stops one odd question from setting off a long chain of calls.</p>
<ul><li><strong>Leave room for the answer.</strong> One tool call plus the reply is two steps. Two calls that depend on each other need three.</li>
<li><strong>One step can hold several calls.</strong> For "Where are 1042 and 1050?" the model may ask for both at once.</li>
<li><strong>If you don't set it,</strong> the SDK currently allows about 1.5 steps per tool, up to 25. With one tool that's only two steps.</li></ul>
<p>On the last step the SDK no longer runs tools. If the model asks for one there, the run ends and <code>$response->text</code> may be empty. Check for that before you show the answer.</p>`,
          code: [
            { file: 'routes/web.php', src: String.raw`use App\Ai\Agents\SupportAgent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Laravel\Ai\Responses\Data\FinishReason;

Route::post('/support', function (Request $request) {
    $data = $request->validate(['message' => 'required|string|max:2000']);

    $response = (new SupportAgent($request->user()))->prompt($data['message']);

    // The last reply was still asking for a tool, so there is no final answer.
    if ($response->steps->last()->finishReason === FinishReason::ToolCalls) {
        return 'That took too long to look up. Please ask about one order at a time.';
    }

    return $response->text;
})->middleware('auth');`, in: { for: 'The agent has #[MaxSteps(2)], and the customer sends', text: String.raw`Check order 1042. If it has shipped, check 1050 too.` }, out: { for: 'Step by step, with a limit of 2 and then 3', text: String.raw`MaxSteps(2)
  Step 1: asks for order 1042, and the tool runs
  Step 2: asks for order 1050, but this is the last step, so the tool doesn't run
  Customer sees: That took too long to look up. Please ask about one order at a time.

MaxSteps(3)
  Step 1: asks for order 1042, and the tool runs
  Step 2: asks for order 1050, and the tool runs
  Step 3: Order 1042 has shipped. Order 1050 is still being packed.` } }
          ] },
        { name: 'If handle() throws, the model reads the error', text: `<p>An exception in a tool doesn't crash the run. Laravel reports it as usual, and the model receives "The tool call failed:" followed by the exception message. It can then apologise or try something else.</p>
<p>That message can hold private details, such as an internal address or a piece of SQL, and the model might repeat them to the customer. For failures you expect, catch the exception and return a sentence you'd be happy for the customer to see.</p>`,
          code: [
            { file: 'Without a catch', src: String.raw`public function handle(Request $request): Stringable|string
{
    return Http::timeout(5)
        ->get('http://shipping.internal/track/'.$request->integer('order_id'))
        ->throw()
        ->body();
}`, in: { for: 'The shipping service is down', text: String.raw`{"order_id": 1042}` }, out: { for: 'What the model gets back, internal address included', text: String.raw`The tool call failed: cURL error 28: Operation timed out after 5001 milliseconds with 0 bytes received for http://shipping.internal/track/1042` } },
            { file: 'With a catch', src: String.raw`use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;

public function handle(Request $request): Stringable|string
{
    try {
        return Http::timeout(5)
            ->get('http://shipping.internal/track/'.$request->integer('order_id'))
            ->throw()
            ->body();
    } catch (ConnectionException|RequestException $e) {
        report($e); // You still get the full error in your logs.

        return 'Tracking is unavailable right now. Ask the customer to try again in an hour.';
    }
}`, about: 'ConnectionException means the service could not be reached. RequestException means it answered with an error, such as a 500.', in: { for: 'The same failure', text: String.raw`{"order_id": 1042}` }, out: { for: 'What the model gets, then what the customer might read', text: String.raw`To the model:
Tracking is unavailable right now. Ask the customer to try again in an hour.

To the customer:
Sorry, I can't check tracking at the moment. Please try again in about an hour.` } }
          ] },
        { name: 'Check which tools really ran', text: `<p>An answer can sound right even when the model never looked anything up. While you're building, print <code>$response->toolResults</code>. It lists every tool call with its arguments and what came back. An empty list means the model answered without your tools.</p>`,
          code: [
            { file: 'routes/console.php', src: String.raw`use App\Ai\Agents\SupportAgent;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;

Artisan::command('support:test {message}', function (string $message) {
    $response = (new SupportAgent(User::first()))->prompt($message);

    foreach ($response->toolResults as $call) {
        $this->line($call->name.' '.json_encode($call->arguments));
        $this->line(($call->failed ? 'Failed: ' : 'Returned: ').$call->text());
    }

    $this->info($response->text);
});`, in: { for: 'Run it in the terminal', text: String.raw`php artisan support:test "Where is order 1042?"` }, out: { text: String.raw`LookupOrder {"order_id":1042}
Returned: {"id":1042,"status":"shipped","total":"45.00","shipped_at":"2026-12-26T02:15:00.000000Z"}
Order 1042 shipped on December 26, so it's on its way to you.` } }
          ] }
      ],
      quiz: [
        { q: 'Who actually runs the code in handle()?', a: ['The AI provider', 'Your Laravel app', 'The model'], c: 1, why: 'The model only asks. Your app runs the method, so your permissions and database rules still apply.' },
        { q: 'What does MaxSteps(5) limit?', a: ['The length of the answer', 'The number of tools you can register', 'The number of model round trips in one run'], c: 2, why: 'Each time the model replies counts as a step, including replies that call a tool.' }
      ],
      task: 'Write a <code>CustomerHistory</code> tool that returns the user\'s last five orders. Then ask, "What did I buy recently, and has it all shipped?"'
    },
    {
      id: 'memory',
      title: 'Conversation memory',
      tag: 'The RemembersConversations trait stores and retrieves conversation history from your database automatically.',
      docs: 'remembering-conversations',
      videos: [{ yt: 'mZbyCIOFWsE' }],
      laracasts: [3],
      what: `<p>Models have no memory. Each request starts blank, so "Can I return it?" fails because the model has forgotten what "it" is.</p>
<p>Chat apps get around this by sending the earlier messages again every time. The <code>RemembersConversations</code> trait does that for you. It saves each message to your database and loads the history on the next prompt.</p>`,
      how: [
        ['Start with a user', '<code>forUser($user)</code> begins a new conversation and gives you its ID.'],
        ['Messages are saved', 'The question and the answer go into the <code>agent_conversation_messages</code> table.'],
        ['Continue with the ID', '<code>continue($id, as: $user)</code> loads the earlier messages.'],
        ['The model sees the thread', 'The history is sent with the new message, so "it" makes sense.']
      ],
      code: [
        { file: 'app/Ai/Agents/SupportAgent.php', note: 'Add the interface and the trait.', src: String.raw`<?php

namespace App\Ai\Agents;

use Laravel\Ai\Concerns\RemembersConversations;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\Conversational;
use Laravel\Ai\Promptable;

class SupportAgent implements Agent, Conversational
{
    use Promptable, RemembersConversations;

    public function instructions(): string
    {
        return 'You are a friendly support rep for an online shop.';
    }
}`, in: { for: 'Two messages in the same conversation', text: String.raw`1. My order number is 1042.
2. What was my order number again?` }, out: { text: String.raw`1. Thanks! How can I help you with order 1042?
2. Your order number is 1042.` } },
        { file: 'app/Http/Controllers/ChatController.php', note: 'One endpoint for new and existing chats.', src: String.raw`<?php

namespace App\Http\Controllers;

use App\Ai\Agents\SupportAgent;
use Illuminate\Http\Request;
use Laravel\Ai\Contracts\ConversationStore;

class ChatController extends Controller
{
    public function send(Request $request, ConversationStore $store)
    {
        $data = $request->validate([
            'message' => 'required|string|max:2000',
            'conversation_id' => 'nullable|string',
        ]);

        $user = $request->user();
        $id = $data['conversation_id'] ?? null;

        // The SDK does not check who owns a conversation. You must.
        if ($id) {
            abort_unless($store->conversationBelongsTo(
                $id, $user->getMorphClass(), $user->getKey()
            ), 403);
        }

        $response = (new SupportAgent)
            ->continueOrStart($id, as: $user)
            ->prompt($data['message']);

        return [
            'reply' => $response->text,
            'conversation_id' => $response->conversationId,
        ];
    }
}`, in: { for: 'What the chat page sends first. There is no conversation yet, so the ID is null.', text: String.raw`{
  "message": "My order number is 1042.",
  "conversation_id": null
}` }, out: { for: 'The JSON your app sends back. Send the same conversation_id with the next message.', text: String.raw`{
  "reply": "Thanks! How can I help you with order 1042?",
  "conversation_id": "019b6312-7c40-7a1e-9f52-3d8e1c6b2a90"
}` } },
        { file: 'Pick up where they left off', src: String.raw`$response = (new SupportAgent)
    ->continueLastConversation($user)
    ->prompt('Any update on that order?');`, about: '$user is the logged-in customer. The SDK finds their latest conversation, so you don\'t need its ID.', in: { for: 'Sent the next day. In the earlier chat, the customer gave order number 1042.', text: String.raw`Any update on that order?` }, out: { for: 'echo $response. The customer said "that order", and the agent knows which one.', text: String.raw`I don't have a new update on order 1042 yet. Would you like me to pass this to our team?` } }
      ],
      tips: [
        'Publish and run the SDK migrations first, or there is nowhere to save messages.',
        'Don\'t also write a <code>messages()</code> method. It replaces the trait\'s version, and saved history won\'t load.',
        'Long chats cost more, because the old messages are sent and billed each time.',
        'The SDK makes one extra AI call to title each new chat. Set <code>ai.conversations.generate_title</code> to <code>false</code> to stop that.'
      ],
      changed: 'SDK 1.0 stores each turn in one <code>steps</code> column instead of <code>tool_calls</code> and <code>tool_results</code>. Also, <code>continueLastConversation()</code> now finds the last chat with <em>this</em> agent, not with any agent.',
      quiz: [
        { q: 'How does the model "remember" earlier messages?', a: ['The provider keeps them for you', 'They are sent again with each request', 'The model learns from them'], c: 1, why: 'The history is reloaded and sent every time, which is also why long chats cost more.' },
        { q: 'A user sends another person\'s conversation_id. What stops them reading it?', a: ['The SDK blocks it', 'The trait checks the user', 'Only a check you write'], c: 2, why: 'continue() and continueOrStart() don\'t verify the owner. Authorize the conversation first.' }
      ],
      task: 'Ask about an order, then send "Can I return it?" with the same conversation ID. Send it again without the ID and compare.'
    },
    {
      id: 'streaming',
      title: 'Streaming and broadcasting',
      tag: 'Show replies word by word as they are generated.',
      docs: 'streaming',
      videos: [{ yt: 'M-qvyFTx66s' }],
      laracasts: [5],
      what: `<p>A full answer can take several seconds. Streaming shows each piece of text as it's written, so the user sees progress right away. The total time is the same, but it feels much faster.</p>
<p>There are two ways to deliver it:</p>
<ul><li><strong>Streaming</strong> sends the text down the same HTTP request. It's simple and suits most chat boxes.</li>
<li><strong>Broadcasting</strong> sends it over WebSockets, usually from a queue. Use it when the work runs in the background or several people watch the same reply.</li></ul>`,
      how: [
        ['Call stream()', 'Use it in place of <code>prompt()</code> and return the result from your route.'],
        ['Laravel keeps the connection open', 'It sends server-sent events, one small message per chunk.'],
        ['The browser reads chunks', 'Each <code>text_delta</code> event carries a few more characters.'],
        ['then() runs at the end', 'Use it to log usage or save the conversation ID.']
      ],
      code: [
        { file: 'routes/web.php', src: String.raw`use App\Ai\Agents\SupportAgent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Laravel\Ai\Responses\StreamedAgentResponse;

Route::post('/chat/stream', function (Request $request) {
    $data = $request->validate(['message' => 'required|string|max:2000']);

    return (new SupportAgent)
        ->forUser($request->user())
        ->stream($data['message'])
        ->then(function (StreamedAgentResponse $response) {
            Log::info('Reply done', ['tokens' => $response->usage->totalTokens()]);
        });
})->middleware('auth');`, in: { for: 'POST /chat/stream', text: String.raw`{
  "message": "Hello"
}` }, out: { for: 'What the browser receives, one piece at a time (IDs shortened)', text: String.raw`data: {"id":"01kd1","invocation_id":"019b6","type":"stream_start","provider":"openai","model":"gpt-6.2-sol","timestamp":1798424100,"metadata":null}

data: {"id":"01kd2","invocation_id":"019b6","type":"text_delta","message_id":"msg_1","delta":"Hello! ","timestamp":1798424100}

data: {"id":"01kd3","invocation_id":"019b6","type":"text_delta","message_id":"msg_1","delta":"How can I ","timestamp":1798424101}

data: {"id":"01kd4","invocation_id":"019b6","type":"text_delta","message_id":"msg_1","delta":"help you?","timestamp":1798424101}

data: [DONE]` } },
        { file: 'resources/js/chat.js', lang: 'js', note: 'Read the stream and add each piece to the bubble.', src: String.raw`async function ask(message, bubble) {
  const response = await fetch('/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
    },
    body: JSON.stringify({ message }),
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop(); // the last piece may be incomplete

    for (const line of events) {
      const data = line.replace(/^data: /, '');
      if (data === '[DONE]') return;

      const event = JSON.parse(data);
      if (event.type === 'text_delta') bubble.textContent += event.delta;
    }
  }
}`, about: 'bubble is the element on your page that shows the reply.', in: { text: String.raw`ask('Hello', document.querySelector('#bubble'));` }, out: { for: 'The chat bubble as the pieces arrive', text: String.raw`Hello!
Hello! How can I
Hello! How can I help you?` } },
        { file: 'Broadcast from a queue', note: 'Use a private channel for private chats.', src: String.raw`use App\Ai\Agents\SupportAgent;
use Illuminate\Broadcasting\PrivateChannel;

(new SupportAgent)->broadcastOnQueue(
    'Where is my order?',
    new PrivateChannel('chat.'.$user->id),
);`, in: { text: String.raw`Message: Where is my order?
Channel: chat.7   (when $user->id is 7)` }, out: { for: 'Events sent to the private channel, once a queue worker runs the job', text: String.raw`stream_start  {"provider": "openai", "model": "gpt-6.2-sol", ...}
text_delta    {"delta": "Could you ", ...}
text_delta    {"delta": "share your order number?", ...}
stream_end    {"reason": "stop", ...}` } },
        { file: 'Listen with Laravel Echo', lang: 'js', note: 'The dot before the event name is required.', src: String.raw`Echo.private('chat.' + userId)
  .listen('.text_delta', (event) => (bubble.textContent += event.delta))
  .listen('.stream_failed', () => (bubble.textContent = 'Sorry, please try again.'));`, about: 'userId is the logged-in user\'s ID. It must match the channel name used in PHP.', in: { for: 'Two events arriving on channel chat.7', text: String.raw`text_delta  {"delta": "Could you "}
text_delta  {"delta": "share your order number?"}` }, out: { for: 'The chat bubble', text: String.raw`If it works:  Could you share your order number?
If it fails:  Sorry, please try again.` } }
      ],
      tips: [
        'Add model text with <code>textContent</code>, not <code>innerHTML</code>, so it can\'t inject markup.',
        'If text arrives all at once, a proxy is probably buffering it. Check your nginx buffering settings.',
        'Some WebSocket services cap messages at about 10 KB. Skip big tool events with <code>#[WithoutBroadcasting]</code>.',
        'Using Vercel\'s <code>useChat</code>? Add <code>->usingVercelDataProtocol()</code> and skip the custom reader.'
      ],
      changed: 'If the video calls <code>usingVercelDataProtocol(true)</code>, remove the <code>true</code>. SDK 1.0 no longer takes a boolean there.',
      quiz: [
        { q: 'What does streaming improve most?', a: ['The token cost', 'How soon the user sees something', 'The quality of the answer'], c: 1, why: 'It costs the same and takes the same total time, but the first words appear quickly.' },
        { q: 'When is broadcasting the better choice?', a: ['For any chat box', 'When a queued job produces the reply', 'When you have no WebSocket server'], c: 1, why: 'A queued job has no open HTTP request to stream into, so it broadcasts over WebSockets.' }
      ],
      task: 'Build a bare page with one input and one empty <code>&lt;p&gt;</code>. Stream a reply into it, then watch the events in your browser\'s Network tab.'
    },
    {
      id: 'queueing',
      title: 'Queueing',
      tag: 'Run agents in the background through Laravel queues.',
      docs: 'queueing',
      videos: [{ yt: '39rkuXZEe6I', at: 286, note: 'Starts at the queueing part.' }],
      what: `<p>AI calls are slow, and most of them don't need the user to wait. Tagging a ticket or summarizing a document can happen after the page loads.</p>
<p>Swap <code>prompt()</code> for <code>queue()</code> and the call becomes a normal Laravel job. The user gets an instant reply, and your worker does the slow part.</p>`,
      how: [
        ['Call queue()', 'It takes the same message you\'d give to <code>prompt()</code>.'],
        ['Laravel stores a job', 'Your request ends right away.'],
        ['A worker runs the agent', 'It uses the queue setup you already have.'],
        ['then() or catch() runs', 'You save the result, or handle the failure.']
      ],
      code: [
        { file: 'app/Http/Controllers/TicketController.php', note: 'Save first, classify later.', frag: true, src: String.raw`public function store(Request $request)
{
    $data = $request->validate(['message' => 'required|string|max:5000']);

    $ticket = Ticket::create([...$data, 'status' => 'classifying']);
    $ticketId = $ticket->id;

    (new TicketClassifier)
        ->queue($ticket->message)
        ->then(function ($response) use ($ticketId) {
            Ticket::whereKey($ticketId)->update([
                'category' => $response['category'],
                'priority' => $response['priority'],
                'status' => 'open',
            ]);
        })
        ->catch(function (Throwable $e) use ($ticketId) {
            report($e);
            Ticket::whereKey($ticketId)->update(['status' => 'needs_review']);
        });

    return back()->with('status', 'Thanks! We got your ticket.');
}`, in: { for: 'What the ticket form sends', text: String.raw`{
  "message": "I was charged twice for order 1042. Fix this today!"
}` }, out: { for: 'The same ticket, before and after the job runs', text: String.raw`Right away:           status: classifying   category: null      priority: null
A few seconds later:  status: open          category: billing   priority: high
If the job fails:     status: needs_review  category: null      priority: null` } },
        { file: 'Terminal', lang: 'bash', note: 'Nothing happens until a worker is running.', src: String.raw`php artisan queue:work`, about: 'This keeps running and picks up jobs as they arrive. Leave it open in its own Terminal tab while you test, and press Ctrl+C to stop it.', out: { text: String.raw`INFO  Processing jobs from the [default] queue.

2026-12-28 10:15:02 App\Ai\Agents\TicketClassifier ... RUNNING
2026-12-28 10:15:04 App\Ai\Agents\TicketClassifier ... 2s DONE` } }
      ],
      tips: [
        'Keep the callbacks small. Pass IDs into them, not whole models or <code>$this</code>, because they are serialized into the job.',
        'Show the user a status such as "classifying", so an unfinished result doesn\'t look broken.',
        'Images, audio, transcription and embeddings can be queued the same way.'
      ],
      quiz: [
        { q: 'You call queue() and nothing ever happens. What should you check first?', a: ['The model name', 'Whether a queue worker is running', 'The JSON schema'], c: 1, why: 'queue() only stores the job. A worker has to pick it up.' },
        { q: 'Which task should not be queued?', a: ['Tagging a new ticket', 'A live chat reply the user is watching', 'A nightly report summary'], c: 1, why: 'Someone waiting for a reply should see it stream. Queue the work nobody is watching.' }
      ],
      task: 'Change your ticket endpoint from <code>prompt()</code> to <code>queue()</code>, then compare how long the request takes before and after.'
    },
    {
      id: 'middleware',
      title: 'Middleware',
      tag: 'Code that runs before or after every agent call, for logging, budgets or safety checks.',
      docs: 'middleware',
      videos: [{ yt: '39rkuXZEe6I', at: 368, until: 583, note: 'Starts at the middleware part.' }],
      laracasts: [11],
      what: `<p>You know HTTP middleware: code that wraps every request. Agent middleware is the same idea, wrapped around each call to the model.</p>
<p>It's the place for rules that apply every time, such as logging, spending limits, blocking unsafe prompts and hiding a tool after it's been used.</p>
<p>It runs once per <em>step</em>, not once per question. If the agent calls two tools and then answers, that's three steps, so your middleware runs three times.</p>`,
      how: [
        ['The step arrives', 'You get a <code>PendingStep</code> with the model, messages, tools and usage so far.'],
        ['You inspect or change it', 'Methods like <code>withoutTools()</code> return a changed copy.'],
        ['Pass it on', '<code>$next($step)</code> continues to the next middleware, then to the model.'],
        ['React to the reply', 'Chain <code>then()</code> to run code once the model has answered.']
      ],
      code: [
        { file: 'Terminal', lang: 'bash', src: String.raw`php artisan make:agent-middleware LogSteps`, about: 'LogSteps is a name you choose. Middleware is code that runs around every step the agent takes.', out: { text: String.raw`INFO  Agent Middleware [app/Ai/Middleware/LogSteps.php] created successfully.` } },
        { file: 'app/Ai/Middleware/LogSteps.php', src: String.raw`<?php

namespace App\Ai\Middleware;

use Closure;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Gateway\StepResponse;
use Laravel\Ai\PendingStep;

class LogSteps
{
    public function handle(PendingStep $step, Closure $next)
    {
        $started = microtime(true);

        return $next($step)->then(function (StepResponse $response) use ($step, $started) {
            Log::info('AI step', [
                'step' => $step->number,
                'model' => $step->model,
                'input_tokens' => $response->usage->inputTokens,
                'output_tokens' => $response->usage->outputTokens,
                'seconds' => round(microtime(true) - $started, 2),
            ]);
        });
    }
}`, about: 'This example is for an agent with the LookupOrder tool, so it takes two steps: one to ask for the tool and one to write the reply.', in: { text: String.raw`Where is order 1042?` }, out: { for: 'Lines in storage/logs/laravel.log', text: String.raw`[2026-12-28 10:15:02] local.INFO: AI step {"step":1,"model":"gpt-6.2-sol","input_tokens":412,"output_tokens":28,"seconds":1.24}
[2026-12-28 10:15:04] local.INFO: AI step {"step":2,"model":"gpt-6.2-sol","input_tokens":498,"output_tokens":61,"seconds":1.87}` } },
        { file: 'app/Ai/Agents/SupportAgent.php', note: 'Attach it, and stop runs that use too many tokens.', src: String.raw`<?php

namespace App\Ai\Agents;

use App\Ai\Middleware\LogSteps;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasMiddleware;
use Laravel\Ai\Middleware\Stop;
use Laravel\Ai\PendingStep;
use Laravel\Ai\Promptable;

class SupportAgent implements Agent, HasMiddleware
{
    use Promptable;

    public function instructions(): string
    {
        return 'You are a friendly support rep for an online shop.';
    }

    public function middleware(): array
    {
        return [
            new LogSteps,
            Stop::when(fn (PendingStep $step) => $step->usage->inputTokens >= 50_000),
        ];
    }
}`, about: 'The limit here is 50,000 input tokens for one run. Laravel runs the list in order, so LogSteps comes first.', in: { text: String.raw`A long request that makes the agent use its tools many times` }, out: { for: 'How Stop decides during a long run. It checks the tokens used so far, before each step.', text: String.raw`Before step 1:       0 tokens used  -> runs
Before step 2:  31,200 tokens used  -> runs
Before step 3:  64,900 tokens used  -> stops here` } }
      ],
      tips: [
        'Always return the result of <code>$next($step)</code>, a <code>StepResponse</code> or <code>StepResult::stop()</code>. Anything else throws an error.',
        'For something that should happen once per question, check <code>$step->isFirstStep()</code>.',
        'Methods like <code>withModel()</code> return a copy. Write <code>$step = $step->withModel(...)</code>, or the change is lost.'
      ],
      changed: 'This API changed the most. Videos made before SDK 1.0 use <code>handle(AgentPrompt $prompt, ...)</code>, and it ran once per question. Now it\'s <code>handle(PendingStep $step, ...)</code>, and it runs once per step. Use the code on this page.',
      quiz: [
        { q: 'An agent calls two tools, one after the other, then answers. How many times does middleware run?', a: ['Once', 'Twice', 'Three times'], c: 2, why: 'There are three model calls: one for each tool request and one for the final answer.' },
        { q: 'What is wrong with writing $step->withoutTools(\'X\'); on its own line?', a: ['Nothing', 'It returns a copy, so the change is lost', 'It removes the tool forever'], c: 1, why: 'The step isn\'t changed in place. Assign the result back to $step before passing it on.' }
      ],
      task: 'Write a middleware that only logs when a step takes longer than five seconds.'
    },
    {
      id: 'provider-tools',
      title: 'Provider tools',
      tag: 'Built-in tools hosted by the AI provider, such as web search and file search.',
      docs: 'provider-tools',
      videos: [{ yt: '7NzT8AVbZyU' }],
      what: `<p>Some tools are so common that the AI companies run them for you. You add one line, and the provider does the searching on its own servers.</p>
<ul><li><strong>WebSearch</strong> finds current information online.</li>
<li><strong>WebFetch</strong> reads a specific page.</li>
<li><strong>FileSearch</strong> searches documents you uploaded to the provider.</li>
<li><strong>CodeExecution</strong> runs code in a sandbox, for maths and data work.</li></ul>
<p>Your own tools run in your app. Provider tools never touch your server.</p>`,
      how: [
        ['Add the tool', 'Return it from <code>tools()</code> next to your own tools.'],
        ['The model decides to search', 'For example, when a question needs today\'s information.'],
        ['The provider runs it', 'Searching happens on their side, within the limits you set.'],
        ['The answer uses the results', 'Sources are available as citations on the response.']
      ],
      code: [
        { file: 'app/Ai/Agents/SupportAgent.php', src: String.raw`<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;
use Laravel\Ai\Providers\Tools\WebSearch;

class SupportAgent implements Agent, HasTools
{
    use Promptable;

    public function instructions(): string
    {
        return <<<'PROMPT'
        You are a support rep for an online shop.
        Use web search only for live courier delays.
        Say when an answer came from the web and not from our own policy.
        PROMPT;
    }

    public function tools(): iterable
    {
        return [
            (new WebSearch)
                ->max(5)
                ->allow(['fedex.com', 'usps.com', 'ups.com']),
        ];
    }
}`, about: 'max(5) allows up to five searches, and allow() limits them to those three websites.', in: { text: String.raw`Is FedEx having delays today?` }, out: { text: String.raw`FedEx's website lists weather delays in parts of the Midwest today. This comes from the web, not from our own shipping policy.` } },
        { file: 'Read the sources', src: String.raw`$response = (new SupportAgent)->prompt('Is FedEx having delays today?');

foreach ($response->meta->citations as $citation) {
    dump($citation);
}`, in: { text: String.raw`Is FedEx having delays today?` }, out: { text: String.raw`Laravel\Ai\Responses\Data\UrlCitation {
  +title: "FedEx Service Alerts"
  +url: "https://www.fedex.com/en-us/service-alerts.html"
  +startIndex: 0
  +endIndex: 71
}` } }
      ],
      table: {
        head: ['Tool', 'Works with'],
        rows: [
          ['WebSearch', 'Anthropic, OpenAI, Azure, Gemini, xAI, Groq, OpenRouter'],
          ['WebFetch', 'Anthropic, Gemini, OpenRouter'],
          ['FileSearch', 'OpenAI, Azure, Gemini, xAI'],
          ['CodeExecution', 'Anthropic, OpenAI, Azure, Gemini, xAI, Groq']
        ]
      },
      tips: [
        'Always set <code>allow()</code>. Without it the agent can repeat anything it finds online to your customer.',
        'Web pages can contain hidden instructions aimed at your agent. Treat results as untrusted.',
        'Searches usually cost extra on top of tokens, so set <code>max()</code> too.',
        'Check the table before you add a failover provider. It needs to support the same tool.'
      ],
      quiz: [
        { q: 'Where does WebSearch run?', a: ['On your server', 'In the browser', 'On the AI provider\'s servers'], c: 2, why: 'That\'s why there is no handle() method to write.' },
        { q: 'Why use allow()?', a: ['To speed up searches', 'To limit which sites the agent can quote from', 'Because it is required'], c: 1, why: 'It keeps answers to sites you trust. It is optional, but you should set it.' }
      ],
      task: 'Add <code>WebSearch</code> limited to <code>laravel.com</code> and ask what\'s new in the latest Laravel release.'
    },
    {
      id: 'sub-agents',
      title: 'Sub-agents',
      tag: 'Agents passed to other agents as tools. Each sub-agent call runs in isolation, without the parent\'s conversation history.',
      docs: 'sub-agents',
      videos: [{ yt: 'Ub-LhKqjfLg' }, { yt: 'HElhXNejS2U' }],
      reads: [{ t: 'Building multi-agent workflows (Laravel blog)', u: 'https://laravel.com/blog/building-multi-agent-workflows-with-the-laravel-ai-sdk' }],
      what: `<p>One agent with twenty tools and three pages of instructions gets confused. Sub-agents split the work. A main agent talks to the user and hands specific jobs to specialists.</p>
<p>It works like a front desk. The receptionist doesn't know refund policy, but knows who does, passes the question along and relays the answer.</p>
<p>The specialist starts with a blank page. It sees only the task the parent wrote, not the chat history, which keeps its context small and focused.</p>`,
      how: [
        ['Return an agent as a tool', 'Put <code>new RefundsAgent</code> in the parent\'s <code>tools()</code>.'],
        ['The parent delegates', 'It writes a task description and calls the sub-agent.'],
        ['The specialist works alone', 'It has its own instructions, tools, provider and model.'],
        ['The result goes back', 'The parent reads it as a tool result and answers the user.']
      ],
      code: [
        { file: 'app/Ai/Agents/RefundsAgent.php', note: 'The specialist.', src: String.raw`<?php

namespace App\Ai\Agents;

use App\Ai\Tools\LookupOrder;
use App\Models\User;
use Laravel\Ai\Attributes\MaxSteps;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\CanActAsTool;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;

#[MaxSteps(4)]
class RefundsAgent implements Agent, CanActAsTool, HasTools
{
    use Promptable;

    public function __construct(private User $user) {}

    public function name(): string
    {
        return 'refunds_specialist';
    }

    public function description(): string
    {
        return 'Decides if an order can be refunded. Include the order number and the reason.';
    }

    public function instructions(): string
    {
        return 'Refunds are allowed within 30 days of delivery. Look up the order, then answer yes or no with the reason.';
    }

    public function tools(): iterable
    {
        return [new LookupOrder($this->user)];
    }
}`, about: 'The front desk agent writes this task. The specialist sees only this text, not the customer\'s chat.', in: { text: String.raw`{"task": "Can order 1042 be refunded? The customer says it arrived broken."}` }, out: { for: 'What the specialist sends back to the front desk', text: String.raw`Yes. Order 1042 was delivered 12 days ago, which is inside the 30-day refund window.` } },
        { file: 'app/Ai/Agents/SupportAgent.php', note: 'The front desk.', src: String.raw`<?php

namespace App\Ai\Agents;

use App\Models\User;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;

class SupportAgent implements Agent, HasTools
{
    use Promptable;

    public function __construct(private User $user) {}

    public function instructions(): string
    {
        return 'You help customers. Send every refund question to the refunds specialist.';
    }

    public function tools(): iterable
    {
        return [new RefundsAgent($this->user)];
    }
}`, in: { for: 'A customer\'s message', text: String.raw`Can I get a refund for order 1042? It came broken.` }, out: { for: 'What happens, step by step', text: String.raw`1. SupportAgent calls refunds_specialist:
   {"task": "Can order 1042 be refunded? The customer says it arrived broken."}
2. RefundsAgent looks up the order and answers:
   Yes. Order 1042 was delivered 12 days ago, which is inside the 30-day refund window.
3. SupportAgent replies to the customer:
   Good news! Order 1042 can be refunded, because it arrived less than 30 days ago.` } }
      ],
      tips: [
        'Since the specialist can\'t see the chat, its description should say what information to include.',
        'Every sub-agent call is at least one more model call, so it adds cost and time. Start with one agent and split when it struggles.',
        'Don\'t put tools that need human approval on a sub-agent. The parent carries on without telling your app about the pending approval.',
        'The parent\'s <code>usage</code> doesn\'t include its sub-agents. Listen for events to count those.'
      ],
      quiz: [
        { q: 'What can a sub-agent see?', a: ['The whole conversation', 'Only the task the parent sends', 'The parent\'s tools'], c: 1, why: 'Each call is isolated, so the parent must pass along every detail that matters.' },
        { q: 'When is splitting into sub-agents worth it?', a: ['Always', 'When one agent has too many jobs to do well', 'When you want lower costs'], c: 1, why: 'Specialists improve focus, but they add extra model calls.' }
      ],
      task: 'Give <code>RefundsAgent</code> a structured output with <code>eligible</code> and <code>reason</code>. The second video shows this pattern.'
    },
    {
      id: 'approval',
      title: 'Human tool approval',
      tag: 'The agent pauses before running a tool so a person can approve it, reject it or edit its arguments.',
      docs: 'human-tool-approval',
      videos: [{ yt: '9VAKbfh13u4' }],
      reads: [{ t: 'Human-in-the-loop tool approval (Laravel News)', u: 'https://laravel-news.com/laravel-ai-sdk-adds-human-in-the-loop-tool-approval' }],
      what: `<p>Looking up an order is harmless. Refunding one isn't. With approval, the agent can <em>propose</em> a risky action, but a person has to say yes before it runs.</p>
<p>The run stops partway and is saved. Someone can approve it seconds or hours later, and the agent carries on from there.</p>`,
      how: [
        ['The model calls a risky tool', 'The tool implements <code>Approvable</code>.'],
        ['The agent pauses', 'Nothing has run yet. The response lists the pending calls.'],
        ['A person decides', 'They approve, reject with a reason, or edit the arguments.'],
        ['The run resumes', 'You continue the conversation and pass the decisions as the prompt.']
      ],
      code: [
        { file: 'app/Ai/Tools/RefundOrder.php', src: String.raw`<?php

namespace App\Ai\Tools;

use App\Models\User;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Approvals\Approval;
use Laravel\Ai\Concerns\InteractsWithApprovals;
use Laravel\Ai\Contracts\Approvable;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

class RefundOrder implements Approvable, Tool
{
    use InteractsWithApprovals;

    public function __construct(private User $user) {}

    public function description(): Stringable|string
    {
        return 'Refund part or all of a customer order.';
    }

    // Small refunds go straight through. Bigger ones need a person.
    protected function needsApproval(Request $request): Approval|bool
    {
        return $request['amount'] <= 10
            ? false
            : Approval::required('This refund is over 10.');
    }

    public function handle(Request $request): Stringable|string
    {
        $order = $this->user->orders()->findOrFail($request['order_id']);
        $order->refund($request['amount']); // your own refund method

        return "Refunded {$request['amount']} on order {$order->id}.";
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'order_id' => $schema->integer()->required(),
            'amount' => $schema->number()->min(1)->required(),
        ];
    }
}`, in: { for: 'What the model fills in, for two refunds', text: String.raw`{"order_id": 1042, "amount": 8}
{"order_id": 1042, "amount": 45}` }, out: { for: 'What the tool does with each amount', text: String.raw`Refund 8 on order 1042:   Refunded 8 on order 1042.
Refund 45 on order 1042:  Paused. "This refund is over 10."` } },
        { file: 'Pause', note: 'The agent must remember conversations for this to work.', src: String.raw`$response = (new SupportAgent)
    ->forUser($user)
    ->prompt('Please refund 45 on order 1042.');

if ($response->hasPendingApprovals()) {
    foreach ($response->pendingApprovals as $approval) {
        // Show these to the person who decides.
        dump($approval->id, $approval->tool, $approval->arguments, $approval->reason);
    }
}`, in: { text: String.raw`Please refund 45 on order 1042.` }, out: { for: 'The values shown by dump()', text: String.raw`id:         "call_abc"
tool:       "RefundOrder"
arguments:  ["order_id" => 1042, "amount" => 45]
reason:     "This refund is over 10."` } },
        { file: 'Resume', src: String.raw`use App\Ai\Agents\SupportAgent;
use Laravel\Ai\Approvals\Decision;
use Laravel\Ai\Approvals\Decisions;

// Check that this person may decide on this conversation first.
$response = (new SupportAgent)
    ->continue($conversationId, as: $user)
    ->prompt(Decisions::from([
        'call_abc' => Decision::approve(),
        'call_def' => Decision::reject('Past the 30-day window.'),
        'call_ghi' => Decision::edit(['order_id' => 1042, 'amount' => 20]),
    ]));`, about: 'Names like call_abc are the approval IDs from the Pause sample. You give one decision for each call that is waiting.', in: { for: 'What a manager decided about three waiting refunds', text: String.raw`call_abc  approve
call_def  reject, because it is past the 30-day window
call_ghi  approve, but change the amount to 20` }, out: { for: 'What the model is told about each call', text: String.raw`call_abc  approved  Refunded 45 on order 1042.
call_def  rejected  Past the 30-day window.
call_ghi  edited    Refunded 20 on order 1042.` } }
      ],
      tips: [
        'The agent needs history to resume. Use <code>RemembersConversations</code>, or pass the messages with <code>withMessages()</code>.',
        'Every pending call needs a decision. Use <code>->rejectRemaining()</code> to cover the ones you didn\'t list.',
        'The SDK doesn\'t check who is approving. Authorize that person yourself.',
        'If the model fails after an approval, the tool has already run. Continue with a normal message; don\'t send the approval again.'
      ],
      quiz: [
        { q: 'When the agent pauses, has the refund happened?', a: ['Yes, but it can be undone', 'No, the tool hasn\'t run', 'Only partly'], c: 1, why: 'The pause comes before handle() runs.' },
        { q: 'Why does approval need conversation history?', a: ['To pick up the paused run where it stopped', 'To write a chat title', 'To save tokens'], c: 0, why: 'The decision may come much later in a new request, so the paused turn has to be loaded again.' }
      ],
      task: 'Make a delete or send-email tool approvable. Reject the first call with a reason and see how the agent responds.'
    },
    {
      id: 'mcp',
      title: 'MCP tools',
      tag: 'Connect your agent to external MCP servers, or expose your app as an MCP server.',
      docs: 'mcp-tools',
      videos: [{ yt: '099D8ubK8KE' }],
      laracasts: [13],
      reads: [
        { t: 'Laravel AI agents now support MCP servers (Laravel blog)', u: 'https://laravel.com/blog/laravel-ai-agents-now-support-mcp-servers' },
        { t: 'Laravel MCP documentation', u: 'https://laravel.com/docs/mcp' }
      ],
      what: `<p>MCP (Model Context Protocol) is a shared standard for connecting AI to tools. It's often compared to USB: any MCP app can plug into any MCP server.</p>
<p>It goes both ways:</p>
<ul><li><strong>Your agent as the client.</strong> Use tools that someone else built, such as GitHub's.</li>
<li><strong>Your app as the server.</strong> Let Claude, an editor or another agent use your app's features.</li></ul>`,
      how: [
        ['Connect to a server', 'The client opens a web address or starts a local command.'],
        ['Ask what it offers', 'The server returns its tools with descriptions and schemas.'],
        ['Spread them into tools()', 'The SDK wraps each one like a normal tool.'],
        ['The agent calls them', 'The call goes to the MCP server and the result comes back.']
      ],
      code: [
        { file: 'Terminal', lang: 'bash', src: String.raw`composer require laravel/mcp
php artisan make:mcp-server SupportServer
php artisan make:mcp-tool TriageTicketTool`, about: 'Adds the MCP package, then creates a server and one tool. The server is what other AI apps connect to.', out: { for: 'The two make commands print', text: String.raw`INFO  Server [app/Mcp/Servers/SupportServer.php] created successfully.

INFO  Tool [app/Mcp/Tools/TriageTicketTool.php] created successfully.` } },
        { file: 'Use someone else\'s tools', note: 'Inside your agent class.', src: String.raw`<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Promptable;
use Laravel\Mcp\Client;

class DevAgent implements Agent, HasTools
{
    use Promptable;

    public function instructions(): string
    {
        return 'You help the team look up project information.';
    }

    public function tools(): iterable
    {
        return [
            ...Client::web('https://mcp.example.com')
                ->withToken(config('services.example_mcp.token'))
                ->tools(),
        ];
    }
}`, about: 'Replace the address and token with those of the server you want to use.', in: { text: String.raw`When is the Atlas project due?` }, out: { for: 'If that server offers a tool called search_projects (a made-up example)', text: String.raw`The agent calls search_projects {"query": "Atlas"}
Then it replies: Atlas is due on January 15.` } },
        { file: 'app/Mcp/Tools/TriageTicketTool.php', note: 'Offer your own feature to other AI apps.', src: String.raw`<?php

namespace App\Mcp\Tools;

use App\Ai\Agents\TicketClassifier;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Mcp\Request;
use Laravel\Mcp\Response;
use Laravel\Mcp\Server\Attributes\Description;
use Laravel\Mcp\Server\Tool;

#[Description('Classifies a support ticket by category and priority.')]
class TriageTicketTool extends Tool
{
    public function handle(Request $request): Response
    {
        $data = $request->validate(['message' => 'required|string|max:5000']);

        $result = (new TicketClassifier)->prompt($data['message']);

        return Response::text("{$result['category']} / {$result['priority']}");
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'message' => $schema->string()
                ->description('The customer message to classify.')
                ->required(),
        ];
    }
}`, in: { for: 'What the other AI app sends', text: String.raw`{"message": "I was charged twice!"}` }, out: { text: String.raw`billing / high` } },
        { file: 'routes/ai.php', note: 'Add TriageTicketTool to the server\'s $tools array, then register the server.', src: String.raw`use App\Mcp\Servers\SupportServer;
use Laravel\Mcp\Facades\Mcp;

Mcp::web('/mcp/support', SupportServer::class)
    ->middleware(['auth:sanctum', 'throttle:mcp']);`, in: { for: 'Another AI app calls your tool at /mcp/support', text: String.raw`{
  "name": "triage-ticket-tool",
  "arguments": { "message": "I was charged twice!" }
}` }, out: { for: 'What that app gets back', text: String.raw`{
  "content": [{ "type": "text", "text": "billing / high" }],
  "isError": false
}` } }
      ],
      tips: [
        'Only connect to servers you trust. Their tool descriptions and results go straight into your agent\'s context.',
        'Protect your own web server with authentication and throttling, like any public API.',
        'There are two similar classes: <code>Laravel\\Ai\\Contracts\\Tool</code> for your agents and <code>Laravel\\Mcp\\Server\\Tool</code> for MCP servers.',
        'Don\'t want every tool? The client returns a collection, so you can filter it first.'
      ],
      changed: 'SDK 1.0 needs <code>laravel/mcp</code> version 1.0 or newer. The video on this page is from February 2026, before that release.',
      quiz: [
        { q: 'You want Claude Desktop to classify tickets using your app. What do you build?', a: ['An MCP client', 'An MCP server', 'A sub-agent'], c: 1, why: 'A server offers tools. The client is the side that uses them.' },
        { q: 'What does the ... in ...Client::web(...)->tools() do?', a: ['Runs the tools in parallel', 'Unpacks the collection into the tools array', 'Marks the tools as optional'], c: 1, why: 'tools() returns a collection, and PHP\'s spread operator adds each item to your array.' }
      ],
      task: 'Expose your <code>TicketClassifier</code> as an MCP tool, then test it with <code>php artisan mcp:inspector mcp/support</code>.'
    },
    {
      id: 'configuration',
      title: 'Configuration and prompt caching',
      tag: 'PHP attributes set the model, max steps and temperature. UseCheapestModel and UseSmartestModel pick a model automatically.',
      docs: 'agent-configuration',
      videos: [],
      reads: [{ t: 'Prompt caching (Laravel docs)', u: 'https://laravel.com/docs/ai-sdk#prompt-caching' }],
      what: `<p>Attributes are the settings panel for an agent. They sit above the class, so you can see at a glance which model it uses and how far it may go.</p>
<p><strong>Prompt caching</strong> is a discount for repeating yourself. Every call sends the same long instructions and tool list. With caching, the provider stores that opening part and charges less to read it again.</p>
<p>OpenAI, Gemini, Groq, DeepSeek and xAI cache automatically. Anthropic and Bedrock cache only when you ask.</p>`,
      how: [
        ['Set attributes', 'Laravel reads them each time the agent runs.'],
        ['Call-time values win', 'Passing <code>model:</code> to <code>prompt()</code> overrides the attribute.'],
        ['First call writes the cache', 'The provider stores the start of the prompt, for five minutes by default.'],
        ['Later calls read it', 'The same opening text is billed at a lower rate.']
      ],
      code: [
        { file: 'app/Ai/Agents/PolicyAgent.php', note: 'Fixed model, with caching on.', src: String.raw`<?php

namespace App\Ai\Agents;

use Laravel\Ai\Attributes\CacheInstructions;
use Laravel\Ai\Attributes\CacheToolDefinitions;
use Laravel\Ai\Attributes\MaxSteps;
use Laravel\Ai\Attributes\MaxTokens;
use Laravel\Ai\Attributes\Model;
use Laravel\Ai\Attributes\Provider;
use Laravel\Ai\Attributes\Timeout;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Promptable;

#[Provider(Lab::Anthropic)]
#[Model('claude-opus-5-5')]
#[MaxSteps(8)]
#[MaxTokens(4096)]
#[Timeout(120)]
#[CacheInstructions]
#[CacheToolDefinitions]
class PolicyAgent implements Agent
{
    use Promptable;

    public function instructions(): string
    {
        // Long text that rarely changes is ideal for caching.
        return file_get_contents(resource_path('ai/policy-handbook.md'));
    }
}`, about: 'The lines starting with #[...] are settings. They choose the provider and model, limit the steps and reply length, and turn on caching.', in: { text: String.raw`Handbook: Gifts can be returned within 30 days with the gift receipt. ...
Message:  Can I return a gift?` }, out: { text: String.raw`Yes. Gifts can be returned within 30 days with the gift receipt.` } },
        { file: 'Let Laravel pick the model', src: String.raw`use Laravel\Ai\Attributes\UseCheapestModel;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;

#[UseCheapestModel]
class TagSuggester implements Agent
{
    use Promptable;

    public function instructions(): string
    {
        return 'Suggest three short tags for the text.';
    }
}`, in: { text: String.raw`A handmade blue ceramic mug, safe for the dishwasher.` }, out: { text: String.raw`ceramic, handmade, kitchen` } },
        { file: 'Check that caching works', src: String.raw`$response = (new PolicyAgent)->prompt('Can I return a gift?');

$response->usage->cacheWriteInputTokens; // high on the first call
$response->usage->cacheReadInputTokens;  // high on the next calls`, in: { for: 'The same message, sent twice', text: String.raw`Can I return a gift?
Can I return a gift?` }, out: { text: String.raw`             cacheWriteInputTokens   cacheReadInputTokens
First call   3850                    0
Second call  0                       3850` } }
      ],
      table: {
        head: ['Attribute', 'What it controls'],
        rows: [
          ['Provider, Model', 'Who answers, and with which model'],
          ['MaxSteps', 'How many model round trips one run may take'],
          ['MaxTokens', 'The longest reply allowed'],
          ['Timeout', 'Seconds to wait (60 by default)'],
          ['Temperature, TopP', 'How varied the wording is'],
          ['UseCheapestModel', 'Simple, high-volume work'],
          ['UseSmartestModel', 'Hard reasoning']
        ]
      },
      tips: [
        'Current Claude models, including Opus 5.5 and Sonnet 5.5, want <code>temperature</code> and <code>top_p</code> left out, and some values return a 400 error. Steer the style through your instructions instead.',
        'Don\'t cache instructions that change on every call, like ones containing today\'s date. You\'d pay to write the cache and never read it.',
        'UseCheapestModel and UseSmartestModel can switch models when you update the SDK. Set <code>#[Model]</code> when you need steady cost and behavior.'
      ],
      quiz: [
        { q: 'Your instructions start with the current time. What happens to caching?', a: ['It works as normal', 'It writes a new cache each time and never reuses it', 'It throws an error'], c: 1, why: 'The cache only matches when the opening text is identical.' },
        { q: 'Which agent suits UseCheapestModel?', a: ['A tag suggester', 'A legal contract reviewer', 'A multi-step planner'], c: 0, why: 'Short, simple, high-volume tasks rarely need the most capable model.' }
      ],
      task: 'Add the two caching attributes to an agent with long instructions. Prompt it twice and compare the cache numbers.'
    }
  ]
});
