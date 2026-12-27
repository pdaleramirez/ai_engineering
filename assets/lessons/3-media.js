// Section 3: Media and quick AI tasks
COURSE.push({
  id: 'media-line',
  name: 'Media and quick tasks',
  blurb: 'Images, audio, and small jobs that need no agent.',
  color: 'amber',
  lessons: [
    {
      id: 'images',
      title: 'Images',
      tag: 'Generate images from text, or transform existing images.',
      docs: 'images',
      videos: [{ yt: 'RbHt5rT5xoo' }, { yt: 'L9PlAn_0bmA' }],
      what: `<p>Describe a picture and get a file back. You can also send a photo along with instructions, such as "put this mug on a wooden table", and get an edited version.</p>
<p>You don't need an agent for this. The <code>Image</code> class does it in one chain.</p>`,
      how: [
        ['Describe it', '<code>Image::of(\'...\')</code> takes your prompt.'],
        ['Set the options', 'Choose the shape, the quality and any reference images.'],
        ['Generate', 'The provider makes the image. It often takes many seconds.'],
        ['Store it', '<code>store()</code> saves it to your default disk and returns the path.']
      ],
      code: [
        { file: 'Text to image', src: String.raw`use Laravel\Ai\Image;

$image = Image::of('A blue ceramic mug on a wooden table, soft morning light')
    ->landscape()
    ->quality('high')
    ->timeout(120)
    ->generate();

$path = $image->storePublicly();`, in: { for: 'A description of the picture you want', text: String.raw`A blue ceramic mug on a wooden table, soft morning light` }, out: { for: '$path. The file is the picture of the mug, saved under a random name.', text: String.raw`"q8ZtL2mVx0RfYb6KcW4nJ1sHd9TgPaE3uXiO7vQe.png"` } },
        { file: 'Edit an existing photo', src: String.raw`use Laravel\Ai\Files;
use Laravel\Ai\Image;

$image = Image::of('Place this product on a plain white background.')
    ->attachments([Files\Image::fromStorage('products/mug.jpg')])
    ->square()
    ->generate();

$path = $image->store();`, in: { text: String.raw`Photo:   products/mug.jpg (a mug on a messy desk)
Message: Place this product on a plain white background.` }, out: { for: '$path. The file shows the same mug, now on a white background.', text: String.raw`"Vn3KpT7yBd5WqXz1LsMa9RcJ0hGfE8uIo2vYt6Qk.png"` } },
        { file: 'app/Http/Controllers/ProductImageController.php', note: 'In a real app, queue it.', frag: true, src: String.raw`public function store(Request $request, Product $product)
{
    $data = $request->validate(['prompt' => 'required|string|max:500']);
    $productId = $product->id;

    Image::of($data['prompt'])
        ->square()
        ->queue()
        ->then(function (ImageResponse $image) use ($productId) {
            Product::whereKey($productId)->update([
                'image_path' => $image->storePublicly(),
            ]);
        });

    return back()->with('status', 'Your image is being made.');
}`, in: { for: 'What the product form sends', text: String.raw`{
  "prompt": "A blue ceramic mug on a wooden table, soft morning light"
}` }, out: { for: 'What the user sees, then what is saved when the job is done', text: String.raw`Right away:  Your image is being made.
Later:       image_path = "Hc4RwN8jZe2TvUb6XkQm0PyLf1SaDg9iOo5Kt7Bx.png"` } }
      ],
      tips: [
        'Images are priced per picture and cost far more than text. Limit how many each user can make.',
        'The default image provider is Gemini. Change <code>default_for_images</code>, or pass <code>provider:</code> to <code>generate()</code>.',
        'Good prompts name the subject, the setting, the light and the style.',
        'Watch for both classes called Image: <code>Laravel\\Ai\\Image</code> makes pictures, and <code>Laravel\\Ai\\Files\\Image</code> is an input file.'
      ],
      quiz: [
        { q: 'Why queue image generation?', a: ['It gives better pictures', 'It can take long enough to time out a web request', 'Images can only be queued'], c: 1, why: 'Slow work belongs in the background, with a status shown to the user.' },
        { q: 'How do you edit an existing photo?', a: ['Put its URL in the prompt', 'Pass it to attachments()', 'You can\'t'], c: 1, why: 'Attached images are sent as references along with your instructions.' }
      ],
      task: 'Generate the same prompt with <code>quality(\'low\')</code> and <code>quality(\'high\')</code>. Is the difference worth the price for a thumbnail?'
    },
    {
      id: 'audio',
      title: 'Audio (text to speech)',
      tag: 'Turn text into speech with a chosen voice.',
      docs: 'audio',
      videos: [{ yt: 'PMO8xnjNqNA' }, { yt: 'zIMBaJntO-c', at: 1220, note: 'The audio and transcription part of Taylor Otwell\'s talk.' }],
      reads: [{ t: 'Add text to speech and voice in 20 minutes (DEV)', u: 'https://dev.to/hafiz619/laravel-ai-sdk-add-text-to-speech-and-voice-to-your-app-in-20-minutes-35fb' }],
      what: `<p>Send text, get an audio file. Use it for "listen to this article" buttons, voice replies or accessibility.</p>
<p>You choose the voice, and you can also direct it, much like telling an actor to sound calm or excited.</p>`,
      how: [
        ['Give it text', '<code>Audio::of(\'...\')</code>'],
        ['Pick a voice', '<code>female()</code>, <code>male()</code> or a named <code>voice()</code>.'],
        ['Direct it', '<code>instructions()</code> describes the tone.'],
        ['Save and play', 'Store the file, then use a normal <code>&lt;audio&gt;</code> tag.']
      ],
      code: [
        { file: 'Make the audio', src: String.raw`use Laravel\Ai\Audio;

$audio = Audio::of('Your order has shipped and arrives on Friday.')
    ->female()
    ->instructions('Warm and calm, at a relaxed pace')
    ->generate();

$path = $audio->storePubliclyAs('voice/order-1042.mp3');`, in: { text: String.raw`Text:  Your order has shipped and arrives on Friday.
Voice: female, warm and calm, at a relaxed pace` }, out: { for: '$path. Play the file and you hear a calm female voice say the sentence.', text: String.raw`"voice/order-1042.mp3"` } },
        { file: 'app/Http/Controllers/ArticleAudioController.php', note: 'Make it once, then reuse the file.', frag: true, src: String.raw`public function show(Article $article)
{
    $path = "audio/article-{$article->id}-".md5($article->content).'.mp3';

    if (! Storage::exists($path)) {
        Audio::of($article->content)->generate()->storeAs($path);
    }

    return Storage::response($path);
}`, in: { for: 'The browser asks for article 7', text: String.raw`GET /articles/7/audio

Article text: Damaged items can be returned within 30 days.` }, out: { text: String.raw`HTTP/1.1 200 OK
Content-Type: audio/mpeg

First visit:  makes the audio and saves it, so it takes a few seconds
Next visits:  sends the saved file right away` } },
        { file: 'resources/views/article.blade.php', lang: 'html', src: String.raw`<audio controls preload="none" src="{{ route('articles.audio', $article) }}"></audio>`, about: 'Put this in the page that shows the article. The route name must match the one in your routes file.', in: { text: String.raw`$article is the article with ID 7` }, out: { for: 'The HTML in the browser, which shows a play button', text: String.raw`<audio controls preload="none" src="http://localhost:8000/articles/7/audio"></audio>` } }
      ],
      tips: [
        'Save the file. Making the same speech again costs money every time.',
        'Providers limit how much text one request can hold. Split long articles into parts.',
        'Voice names differ by provider, so a named voice may fail if you switch. <code>male()</code> and <code>female()</code> are safer.',
        'Tell listeners that the voice is AI-generated.'
      ],
      quiz: [
        { q: 'Why put md5 of the content in the file name?', a: ['For security', 'So edited text gets new audio', 'The provider needs it'], c: 1, why: 'When the text changes, the name changes, so old audio is never played by mistake.' }
      ],
      task: 'Make one sentence with three different <code>instructions()</code>: cheerful, serious and whispering.'
    },
    {
      id: 'transcription',
      title: 'Transcription (speech to text)',
      tag: 'Turn audio into text, with optional speaker separation.',
      docs: 'transcription',
      videos: [{ yt: 'zIMBaJntO-c', at: 1220, note: 'Taylor Otwell\'s talk, starting at the audio and transcription part.' }],
      reads: [{ t: 'Transcription with uploads, queues and diarization', u: 'https://richdynamix.com/articles/laravel-ai-sdk-audio-transcription-diarization' }],
      what: `<p>This is the reverse of the last lesson: audio goes in and text comes out. Use it for voice notes, call recordings and captions.</p>
<p><strong>Diarization</strong> means working out who said what. Instead of one block of text, you get segments with a speaker label and start and end times.</p>`,
      how: [
        ['Point to the audio', 'It can be an upload, a stored file or a path.'],
        ['Turn on diarize()', 'Only if you need to tell speakers apart.'],
        ['The provider listens', 'Long recordings take a while, so queue them.'],
        ['Use the text', 'Read <code>$transcript->text</code> or loop over <code>->segments</code>.']
      ],
      code: [
        { file: 'The simple version', src: String.raw`use Laravel\Ai\Transcription;

$transcript = Transcription::fromStorage('calls/1042.mp3')->generate();

echo $transcript->text;`, in: { for: 'A recording', text: String.raw`calls/1042.mp3, where a customer and a support rep talk` }, out: { text: String.raw`Hi, I was charged twice for order 1042. Sorry about that, let me check it for you.` } },
        { file: 'app/Http/Controllers/CallController.php', note: 'Upload, queue, save who said what.', frag: true, src: String.raw`public function store(Request $request)
{
    $request->validate(['audio' => 'required|file|mimes:mp3,wav,m4a|max:20480']);

    $path = $request->file('audio')->store('calls');
    $callId = Call::create(['path' => $path, 'status' => 'processing'])->id;

    Transcription::fromStorage($path)
        ->diarize()
        ->queue()
        ->then(function (TranscriptionResponse $transcript) use ($callId) {
            Call::whereKey($callId)->update([
                'status' => 'done',
                'transcript' => $transcript->segments
                    ->map(fn ($part) => "{$part->speaker}: {$part->text}")
                    ->implode("\n"),
            ]);
        });

    return back()->with('status', 'We are transcribing your call.');
}`, about: 'diarize() separates the speakers. They come back as letters, because the model doesn\'t know their names.', in: { for: 'The upload form sends an audio file, up to 20 MB', text: String.raw`audio: call-1042.mp3` }, out: { for: 'The transcript column when the job is done', text: String.raw`A: Hi, I was charged twice for order 1042.
B: Sorry about that, let me check it for you.
A: Thank you. I need it fixed today.` } },
        { file: 'Turn a call into a ticket', note: 'Combine it with an earlier lesson.', src: String.raw`use App\Ai\Agents\TicketClassifier;
use Laravel\Ai\Transcription;

$text = Transcription::fromStorage('calls/1042.mp3')->generate()->text;

$ticket = (new TicketClassifier)->prompt($text);`, in: { for: 'A recording', text: String.raw`calls/1042.mp3, where a customer says they were charged twice for order 1042 and want it fixed today` }, out: { for: '$ticket->toArray()', text: String.raw`[
  'category'  => 'billing',
  'priority'  => 'high',
  'sentiment' => 'neutral',
  'summary'   => 'Customer was charged twice for order 1042 and wants it fixed today.',
]` } }
      ],
      tips: [
        'Not every provider or model can separate speakers. Test with a real two-person recording.',
        'Speaker labels are generic. You still need to match them to real names.',
        'Get consent before you record or transcribe a call.',
        'Providers limit file size, so compress or split long recordings.'
      ],
      quiz: [
        { q: 'What does diarize() add?', a: ['Better spelling', 'Who said what', 'A translation'], c: 1, why: 'It returns segments labeled by speaker.' }
      ],
      task: 'Record a 30-second voice note, transcribe it, and pass the text to your <code>TicketClassifier</code>.'
    },
    {
      id: 'classification',
      title: 'Classification',
      tag: 'Quick typed answers: yes/no, pick-one or a score. Useful for routing tickets or flagging comments.',
      docs: 'classification',
      videos: [{ yt: 'vjKzu1dp8zQ' }, { yt: 'PgiUiCiKOls' }],
      what: `<p>Sometimes you don't want a paragraph. You want "Is this spam?" answered with a yes and how sure the model is.</p>
<p>Classification asks fixed questions and returns a <strong>probability</strong> with each answer. That lets you write rules: over 90% hide it, 50 to 90% send it to a person, below that let it through.</p>
<ul><li><strong>Boolean:</strong> yes or no.</li><li><strong>Choice:</strong> pick one from a list.</li><li><strong>Score:</strong> a place on a scale, such as calm to angry.</li></ul>`,
      how: [
        ['Give it the text', '<code>Classification::of($text)</code>'],
        ['Ask typed questions', 'Each gets a name and a type.'],
        ['The model scores each option', 'You get probabilities, not prose.'],
        ['You set the cutoff', '<code>isTrue(threshold: 0.9)</code> turns a number into a decision.']
      ],
      code: [
        { file: 'One yes/no question', src: String.raw`use Illuminate\Support\Str;

$isSpam = Str::of($comment->body)->decide('Is this spam?', criteria: [
    'true' => 'Unsolicited ads or scam links.',
    'false' => 'A genuine comment, even a rude one.',
], threshold: 0.9);`, about: 'threshold: 0.9 means "only say true when you are at least 90% sure".', in: { for: '$comment->body, for two comments', text: String.raw`1. Win a FREE phone!!! Click here now
2. This post is terrible.` }, out: { for: '$isSpam', text: String.raw`1. true
2. false` } },
        { file: 'Several questions at once', src: String.raw`use Laravel\Ai\Classification;
use Laravel\Ai\Classification\Boolean;
use Laravel\Ai\Classification\Choice;
use Laravel\Ai\Classification\Score;

$result = Classification::of($ticket->message)
    ->questions([
        'urgent' => new Boolean('Does this need a reply today?'),
        'team' => new Choice('Which team should handle it?', [
            'billing' => 'Payments, invoices and refunds',
            'shipping' => 'Delivery, tracking and lost parcels',
            'product' => 'Faults and how-to questions',
        ]),
        'anger' => new Score('How upset is the customer?', ['Calm', 'Annoyed', 'Furious']),
    ])
    ->classify();

$ticket->update([
    'team' => $result['team']->choice,
    'urgent' => $result['urgent']->isTrue(threshold: 0.8),
    'mood' => $result['anger']->label(),
]);`, in: { for: '$ticket->message', text: String.raw`I was charged twice. Please fix this today!` }, out: { text: String.raw`$result['team']->choice                    "billing"
$result['urgent']->probability             0.93
$result['urgent']->isTrue(threshold: 0.8)  true
$result['anger']->label()                  "Annoyed"` } },
        { file: 'Pick from a collection', note: 'Returns null when the model isn\'t sure enough.', src: String.raw`$team = collect([
    'billing' => 'Payments, invoices and refunds',
    'shipping' => 'Delivery and tracking',
])->decide('Who should handle this?', $ticket->message, threshold: 0.6) ?? 'triage';`, in: { for: '$ticket->message, for two tickets', text: String.raw`1. Where is my parcel?
2. Hello` }, out: { for: '$team', text: String.raw`1. "shipping"
2. "triage"   (the model wasn't sure, so you get the fallback)` } }
      ],
      table: {
        head: ['You need', 'Use'],
        rows: [
          ['A yes/no, a pick or a score, with a probability', 'Classification'],
          ['Several fields, including free text', 'Structured output'],
          ['A written reply', 'A normal agent']
        ]
      },
      tips: [
        'This feature is marked experimental, so its API may change in a minor release.',
        'The default provider is TypeSafe, which makes the Jev model. Add <code>TYPESAFE_API_KEY</code>, or pass <code>provider: \'openai\'</code> to <code>classify()</code>.',
        'Describe each option. "Billing" alone is vague, but "payments, invoices and refunds" is clear.',
        'Pick the threshold from real examples. A wrong "spam" may cost you more than a missed one.'
      ],
      quiz: [
        { q: 'What do you get that structured output doesn\'t give you?', a: ['Valid JSON', 'A probability for each answer', 'Free text'], c: 1, why: 'The probability lets you send uncertain cases to a person.' },
        { q: 'Wrongly hiding a real comment is very bad for you. How should you set the spam threshold?', a: ['Higher', 'Lower', 'Leave it at 0.5'], c: 0, why: 'A higher bar means you hide a comment only when the model is very sure.' }
      ],
      task: 'Classify ten real messages by team. Note which ones the model gets wrong, improve the option descriptions, and run it again.'
    },
    {
      id: 'summarization',
      title: 'Text summarization',
      tag: 'A single summarize call that uses the cheapest model by default.',
      docs: 'text-summarization',
      videos: [],
      what: `<p>This is the smallest AI feature in the SDK: one method on any Laravel string. By default it returns up to three sentences from your provider's cheapest text model.</p>
<p>Use it for previews, email digests and long ticket threads. If you need a special format or tone, write an agent instead.</p>`,
      how: [
        ['Wrap your text', '<code>Str::of($article)</code>'],
        ['Call summarize()', 'The SDK writes the prompt for you.'],
        ['A cheap model answers', 'Unless you choose another model.'],
        ['Save the summary', 'So you pay for it only once.']
      ],
      code: [
        { file: 'The basics', src: String.raw`use Illuminate\Support\Str;

$summary = Str::of($article->content)->summarize();

$short = Str::summarize($article->content, sentences: 1);`, in: { for: '$article->content', text: String.raw`Damaged items can be returned within 30 days of delivery. To start a return, send us your order number and a clear photo of the damage. We check every request within two working days. Once it's approved, we refund your original payment method. Items bought on sale can't be refunded, but you can exchange them.` }, out: { text: String.raw`$summary: Damaged items can be returned within 30 days of delivery. Customers need the order number and a photo of the damage. Refunds go back to the original payment method.

$short:   Damaged items can be returned within 30 days with a photo and order number.` } },
        { file: 'Choose the model', src: String.raw`use Illuminate\Support\Str;
use Laravel\Ai\Enums\Lab;

$summary = Str::of($article->content)->summarize(
    sentences: 4,
    provider: Lab::Anthropic,
    model: 'claude-opus-5-5',
    timeout: 30,
);`, in: { for: '$article->content', text: String.raw`Damaged items can be returned within 30 days of delivery. To start a return, send us your order number and a clear photo of the damage. We check every request within two working days. Once it's approved, we refund your original payment method. Items bought on sale can't be refunded, but you can exchange them.` }, out: { for: '$summary', text: String.raw`Damaged items can be returned within 30 days of delivery. Customers need the order number and a photo. Refunds go back to the original payment method. Sale items can only be exchanged.` } },
        { file: 'app/Jobs/SummarizeArticle.php', note: 'Do it in the background whenever an article changes.', src: String.raw`<?php

namespace App\Jobs;

use App\Models\Article;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Str;

class SummarizeArticle implements ShouldQueue
{
    use Queueable;

    public function __construct(public Article $article) {}

    public function handle(): void
    {
        $this->article->update([
            'summary' => Str::of($this->article->content)->summarize(sentences: 2),
        ]);
    }
}`, about: 'Start it with SummarizeArticle::dispatch($article) after you save an article.', in: { for: '$article->content', text: String.raw`Damaged items can be returned within 30 days of delivery. To start a return, send us your order number and a clear photo of the damage. We check every request within two working days. Once it's approved, we refund your original payment method. Items bought on sale can't be refunded, but you can exchange them.` }, out: { for: 'The article\'s summary column when the job is done', text: String.raw`Damaged items can be returned within 30 days of delivery. Customers need the order number and a photo of the damage.` } }
      ],
      tips: [
        'Don\'t call it inside a Blade view or a loop. Every page view would trigger a paid, slow request.',
        'Summaries can drop important details. Link to the full text.',
        'Very long text may not fit in the model. Summarize it in parts, then summarize the summaries.'
      ],
      quiz: [
        { q: 'You need bullet points in your brand\'s tone. What should you use?', a: ['summarize()', 'An agent with its own instructions', 'Reranking'], c: 1, why: 'summarize() has no option for style. An agent gives you full control.' }
      ],
      task: 'Summarize the same article in one, three and six sentences. What disappears first?'
    }
  ]
});
