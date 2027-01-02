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
{ name: 'Limit how many each user can make', text: String.raw`<p>Images are usually priced per picture and cost far more than a short text reply. One person clicking "try again" can run up a bill, so count them per user.</p>`, code: [
  { file: 'Five images a day', note: 'Put this before Image::of().', src: String.raw`use Illuminate\Support\Facades\RateLimiter;

$allowed = RateLimiter::attempt(
    'images:'.$request->user()->id,
    5,
    fn () => true,
    60 * 60 * 24, // one day, in seconds
);

abort_unless($allowed, 429, 'You can make five images a day.');`, in: { text: String.raw`User 7 asks for image number 5, then number 6` }, out: { text: String.raw`Image 5:  made as normal
Image 6:  429, "You can make five images a day."` } }] },
{ name: 'Know which provider makes your images', text: String.raw`<p>Images have their own default, which is Gemini, even if your text comes from OpenAI. If you only have an OpenAI key, the first image fails. Change the default in <code>config/ai.php</code>, or name the provider in the call.</p>`, code: [
  { file: 'Choose for one call', src: String.raw`use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Image;

$image = Image::of('A blue ceramic mug')->generate(provider: Lab::OpenAI);

$image->meta->provider;`, about: 'To change it everywhere, set \'default_for_images\' => \'openai\'. Anthropic doesn\'t make images.', in: { text: String.raw`A blue ceramic mug` }, out: { text: String.raw`"openai"` } }] },
{ name: 'Say the subject, setting, light and style', text: String.raw`<p>The model fills in whatever you leave out, and it fills it in differently each time. Four details are usually enough to get close to the picture in your head.</p>
<div class="scroll"><table><thead><tr><th>Part</th><th>Example</th></tr></thead><tbody>
<tr><td>Subject</td><td>A blue ceramic mug with a chipped handle</td></tr>
<tr><td>Setting</td><td>on a wooden kitchen table, plain wall behind</td></tr>
<tr><td>Light</td><td>soft morning light from the left</td></tr>
<tr><td>Style</td><td>product photo, sharp focus, no text</td></tr>
</tbody></table></div>`, code: [
  { file: 'Build the prompt from parts', src: String.raw`$prompt = implode(', ', [
    "A {$product->name}",
    'on a wooden kitchen table with a plain wall behind it',
    'soft morning light from the left',
    'product photo, sharp focus, no text',
]);

$image = Image::of($prompt)->square()->generate();`, about: 'Keeping the last three lines the same gives your whole shop one look.', in: { for: '$product->name', text: String.raw`blue ceramic mug` }, out: { for: 'What the picture is likely to show', text: String.raw`"A mug" only:     any color, any background, perhaps a cartoon
The full prompt:  a blue mug on a wooden table, lit from the left, as a photo` } }] },
{ name: 'Rename one of the two Image classes', text: String.raw`<p><code>Laravel\Ai\Image</code> makes pictures. <code>Laravel\Ai\Files\Image</code> is a picture you send in. PHP won't let you import both under the same name, so give one a nickname with <code>as</code>.</p>`, code: [
  { file: 'Use both in one file', src: String.raw`use Laravel\Ai\Files\Image as InputImage;
use Laravel\Ai\Image;

$image = Image::of('Place this product on a plain white background.')
    ->attachments([InputImage::fromStorage('products/mug.jpg')])
    ->generate();`, in: { text: String.raw`products/mug.jpg (a mug on a messy desk)` }, out: { for: 'With the nickname, and without it', text: String.raw`With:     the mug on a white background
Without:  Cannot use Laravel\Ai\Image as Image because the name is already in use` } }] }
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
{ name: 'Make it once and save the file', text: String.raw`<p>Speech that you don't save is paid for again on every play. Save the file, and name it after everything that affects the sound: the text, the voice and the tone. A change to any of them then makes a new file.</p>`, code: [
  { file: 'Reuse a saved file', src: String.raw`$text = 'Your order has shipped.';
$tone = 'Warm and calm';

$path = 'audio/'.md5("female|{$tone}|{$text}").'.mp3';

if (! Storage::exists($path)) {
    Audio::of($text)->female()->instructions($tone)->generate()->storeAs($path);
}`, in: { for: 'Three requests', text: String.raw`1. Your order has shipped.     Warm and calm
2. Your order has shipped.     Warm and calm
3. Your order has shipped.     Excited` }, out: { text: String.raw`1. Makes the audio (paid)
2. Uses the saved file (free)
3. Makes new audio (paid), because the tone changed` } }] },
{ name: 'Split long text at the end of a sentence', text: String.raw`<p>Each provider limits how much text one request can hold, so a long article fails. Split it into parts, but never in the middle of a sentence, or the voice stops in an odd place. Check your provider's limit. This example uses 3,000 characters.</p>`, code: [
  { file: 'One audio file per part', src: String.raw`$parts = [];
$part = '';

foreach (preg_split('/(?<=[.!?])\s+/', trim($article->content)) as $sentence) {
    if ($part !== '' && mb_strlen("{$part} {$sentence}") > 3000) {
        $parts[] = $part;
        $part = '';
    }

    $part = trim("{$part} {$sentence}");
}

$parts[] = $part;

foreach ($parts as $i => $text) {
    Audio::of($text)->female()->generate()
        ->storeAs("audio/article-{$article->id}-part-{$i}.mp3");
}`, about: 'Play the files one after the other. Use the same voice for each, so it sounds like one reader.', in: { text: String.raw`Article 7, with about 7,000 characters` }, out: { text: String.raw`audio/article-7-part-0.mp3
audio/article-7-part-1.mp3
audio/article-7-part-2.mp3` } }] },
{ name: 'Prefer male() and female() to a voice name', text: String.raw`<p>A name such as "alloy" belongs to one provider, and another won't know it. <code>female()</code> and <code>male()</code> work everywhere, because the SDK picks a suitable voice for each provider.</p>`, code: [
  { file: 'Safe with a backup provider', src: String.raw`use Laravel\Ai\Audio;
use Laravel\Ai\Enums\Lab;

$audio = Audio::of('Your order has shipped.')
    ->female()
    ->generate(provider: [Lab::OpenAI, Lab::Gemini]);`, in: { text: String.raw`Your order has shipped.` }, out: { for: 'The voice each provider uses in SDK 1.7', text: String.raw`            female()   male()   voice('alloy')
OpenAI      alloy      ash      alloy
Gemini      Kore       Puck     fails, because Gemini has no "alloy"` } }] },
{ name: 'Tell listeners it\'s an AI voice', text: String.raw`<p>People may think they're hearing a real person. Some providers require you to say so, and some countries do too. One line next to the player is enough.</p>`, code: [
  { file: 'resources/views/article.blade.php', lang: 'html', src: String.raw`<audio controls preload="none" src="{{ route('articles.audio', $article) }}"></audio>
<p>This recording uses an AI-generated voice.</p>`, in: { text: String.raw`$article is the article with ID 7` }, out: { for: 'What the visitor sees', text: String.raw`[ play button ]
This recording uses an AI-generated voice.` } }] }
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
        ->queue(Lab::OpenAI, 'gpt-4o-transcribe-diarize')
        ->then(function (TranscriptionResponse $transcript) use ($callId) {
            Call::whereKey($callId)->update([
                'status' => 'done',
                'transcript' => $transcript->segments
                    ->map(fn ($part) => "{$part->speaker}: {$part->text}")
                    ->implode("\n"),
            ]);
        });

    return back()->with('status', 'We are transcribing your call.');
}`, about: 'diarize() separates the speakers. It needs a model that can do that, and OpenAI\'s default can\'t, so the sample names one. The speakers come back as letters, because the model doesn\'t know their names.', in: { for: 'The upload form sends an audio file, up to 20 MB', text: String.raw`audio: call-1042.mp3` }, out: { for: 'The transcript column when the job is done', text: String.raw`A: Hi, I was charged twice for order 1042.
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
{ name: 'New in 1.7.0: queue audio from a web address', text: String.raw`<p>Phone services often send you a link to a recording, not the file. Before 1.7.0 you had to download it yourself before you could queue it. Now you pass the link to <code>fromUrl()</code>, and the audio is fetched later, while the job runs.</p>
<ul><li><strong>The link must still work when the job runs.</strong> If it expires after a few minutes and your queue is busy, the job fails.</li>
<li><strong>The link must be public.</strong> When the SDK downloads the file, it refuses private addresses such as <code>localhost</code>, and files over 100 MB.</li></ul>`, code: [
  { file: 'app/Http/Controllers/RecordingController.php', note: 'Your phone service calls this when a recording is ready.', frag: true, src: String.raw`public function store(Request $request)
{
    $data = $request->validate(['recording_url' => 'required|url:https']);

    $callId = Call::create(['status' => 'processing'])->id;

    Transcription::fromUrl($data['recording_url'])
        ->queue()
        ->then(function (TranscriptionResponse $transcript) use ($callId) {
            Call::whereKey($callId)->update([
                'status' => 'done',
                'transcript' => $transcript->text,
            ]);
        })
        ->catch(function (Throwable $e) use ($callId) {
            report($e);
            Call::whereKey($callId)->update(['status' => 'failed']);
        });

    return response()->noContent();
}`, about: 'Anyone could send a link to this address, and each one costs you money. Check the signature that your phone service adds to its requests before you run this.', in: { text: String.raw`{
  "recording_url": "https://example.com/calls/1042.mp3"
}` }, out: { for: 'The same call, before and after the job runs', text: String.raw`Right away:       status: processing  transcript: null
After the job:    status: done        transcript: Hi, I was charged twice...
If the link died: status: failed      transcript: null` } }] },
{ name: 'Pick a model that can separate speakers', text: String.raw`<p><code>diarize()</code> doesn't work with every model. OpenAI's default model in the SDK can't do it, so you must name one that can. ElevenLabs, Mistral and Gemini also support it. Groq and OpenRouter don't.</p>`, code: [
  { file: 'Name the provider and model', src: String.raw`use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Transcription;

$transcript = Transcription::fromStorage('calls/1042.mp3')
    ->diarize()
    ->generate(Lab::OpenAI, 'gpt-4o-transcribe-diarize');`, about: 'Test with a real recording of two people. Similar voices and people talking over each other are the hard cases.', in: { text: String.raw`calls/1042.mp3, where a customer and a support rep talk` }, out: { text: String.raw`With the model named:  A: Hi, I was charged twice for order 1042.
                       B: Sorry about that, let me check it for you.

With the default:      LogicException: OpenAI model [gpt-transcribe]
                       does not support diarization.` } }] },
{ name: 'Turn speaker labels into names', text: String.raw`<p>The model hears two voices, not two names, so you get labels such as A and B. If your calls always start the same way, you can work out who is who from the first speaker.</p>`, code: [
  { file: 'The rep always speaks first', src: String.raw`$first = $transcript->segments->first()?->speaker;

$lines = $transcript->segments->map(fn ($part) => sprintf(
    '%s: %s',
    $part->speaker === $first ? 'Support' : 'Customer',
    $part->text,
));

echo $lines->implode("\n");`, about: 'This works for two people. With more, let someone choose the names on the page.', in: { for: 'The segments', text: String.raw`A: Thanks for calling. How can I help?
B: I was charged twice for order 1042.` }, out: { text: String.raw`Support: Thanks for calling. How can I help?
Customer: I was charged twice for order 1042.` } }] },
{ name: 'Get consent first', text: String.raw`<p>In many places you must tell people before you record them, and the audio also goes to an AI company. Ask, and refuse the upload without a yes. Check the rules where you and your customers live.</p>`, code: [
  { file: 'app/Http/Controllers/CallController.php', note: 'The start of store().', src: String.raw`$request->validate([
    'audio' => 'required|file|mimes:mp3,wav,m4a|max:20480',
    'consent' => 'accepted',
]);`, about: 'Add a checkbox named consent to the form: "Everyone on this call agreed to be recorded and transcribed."', in: { text: String.raw`audio:   call-1042.mp3
consent: (not ticked)` }, out: { text: String.raw`The consent field must be accepted.` } }] },
{ name: 'Shrink long recordings', text: String.raw`<p>Providers limit the size of each file. Speech doesn't need music quality, so one channel at a low bit rate is usually fine and much smaller. If it's still too big, cut it into parts.</p>`, code: [
  { file: 'Terminal', lang: 'bash', src: String.raw`# Smaller: one channel, 32 kbps
ffmpeg -i call.wav -ac 1 -b:a 32k call.mp3

# Still too big? Cut it into 10-minute parts
ffmpeg -i call.mp3 -f segment -segment_time 600 -c copy part-%03d.mp3`, about: 'ffmpeg is a free tool that you install separately. Transcribe each part, then join the text in order.', in: { text: String.raw`call.wav, 30 minutes, about 300 MB` }, out: { text: String.raw`call.mp3, about 7 MB

part-000.mp3
part-001.mp3
part-002.mp3` } }] }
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
{ name: 'New in 1.7.0: decisions through Laravel Cloud', text: String.raw`<p>Laravel Cloud can now answer classification questions. It uses <strong>Clef 2</strong>, a model from Cloudflare made for decisions. All three types work: yes/no, pick-one and score. You need a Laravel Cloud key, but no TypeSafe key.</p>`, code: [
  { file: '.env', lang: 'bash', src: String.raw`LARAVEL_CLOUD_MODEL_GATEWAY_API_KEY=your-key-here`, about: 'The same key works for embeddings and for agents that use Laravel Cloud.', out: { for: 'If the key is missing or wrong', text: String.raw`InvalidApiKeyException: Missing or invalid API key for AI provider [laravel-cloud].` } },
  { file: 'Ask through Laravel Cloud', src: String.raw`use Laravel\Ai\Classification;
use Laravel\Ai\Classification\Boolean;
use Laravel\Ai\Enums\Lab;

$result = Classification::of('I was charged twice. Please fix this today!')
    ->question('urgent', new Boolean('Does this need a reply today?'))
    ->classify(Lab::LaravelCloud);

$result['urgent']->probability;
$result['urgent']->isTrue(threshold: 0.8);
$result->meta->model;`, in: { text: String.raw`I was charged twice. Please fix this today!` }, out: { text: String.raw`probability  0.93
isTrue()     true
model        "cloudflare/clef-2"` } },
  { file: 'config/ai.php', skip: true, note: 'Use it everywhere.', src: String.raw`'default_for_classification' => 'laravel-cloud',`, about: 'Now the short helpers, such as Str::of($text)->decide(...), use it too. Test your thresholds again after a switch, because each model scores differently.', in: { for: 'The spam sample above', text: String.raw`Win a FREE phone!!! Click here now` }, out: { for: 'Which provider answers', text: String.raw`Before:  typesafe
After:   laravel-cloud` } }] },
{ name: 'Pin the version, because this may change', text: String.raw`<p>Classification is marked experimental. A minor update, such as 1.7 to 1.8, could rename a method. Allow only small fixes, then move up when you've read the release notes.</p>`, code: [
  { file: 'Terminal', lang: 'bash', src: String.raw`composer require "laravel/ai:~1.7.0"`, about: 'Use the version you have now. composer show laravel/ai tells you.', in: { text: String.raw`Versions released later: 1.7.1, 1.8.0` }, out: { for: 'What composer update installs', text: String.raw`~1.7.0:  1.7.1
^1.7:    1.8.0` } }] },
{ name: 'Add a TypeSafe key, or choose another provider', text: String.raw`<p>Classification has its own default, TypeSafe, which makes the Jev model. Without <code>TYPESAFE_API_KEY</code> the samples fail, even if your OpenAI key works. You can also use a provider you already have.</p>`, code: [
  { file: 'Use OpenAI instead', src: String.raw`use Laravel\Ai\Classification;
use Laravel\Ai\Classification\Boolean;
use Laravel\Ai\Enums\Lab;

$result = Classification::of('I was charged twice. Please fix this today!')
    ->question('urgent', new Boolean('Does this need a reply today?'))
    ->classify(provider: Lab::OpenAI);

$result['urgent']->isTrue();
$result->meta->provider;`, about: 'To change it everywhere, set \'default_for_classification\' => \'openai\' in config/ai.php.', in: { text: String.raw`I was charged twice. Please fix this today!` }, out: { text: String.raw`isTrue()  true
provider  "openai"` } }] },
{ name: 'Describe each option', text: String.raw`<p>A one-word option leaves the model to guess what you mean by it. Is a lost parcel "shipping" or "orders"? A short description settles it.</p>`, code: [
  { file: 'Vague and clear options', src: String.raw`// Vague
new Choice('Which team should handle it?', [
    'billing' => 'Billing',
    'shipping' => 'Shipping',
]);

// Clear
new Choice('Which team should handle it?', [
    'billing' => 'Payments, invoices, refunds and double charges',
    'shipping' => 'Delivery, tracking, lost parcels and shipping fees',
]);`, in: { text: String.raw`Why did you charge me 200 for delivery?` }, out: { for: 'choice, with example probabilities', text: String.raw`Vague:  billing   0.55   (close to a coin toss)
Clear:  shipping  0.91   (the description mentions shipping fees)` } }] },
{ name: 'Choose the threshold with real examples', text: String.raw`<p>Collect messages that you've already judged yourself. Try a few thresholds and count both kinds of mistake. Hiding a real comment is usually worse than letting one advert through, so pick the number with that in mind.</p>`, code: [
  { file: 'Count the mistakes', src: String.raw`// Each item: ['text' => ..., 'spam' => true or false]
$scored = $examples->map(fn ($item) => [
    'spam' => $item['spam'],
    'score' => Classification::of($item['text'])
        ->question('spam', new Boolean('Is this spam?'))
        ->classify()['spam']->probability,
]);

foreach ([0.5, 0.7, 0.9] as $limit) {
    $hidden = $scored->where('spam', false)->where('score', '>=', $limit)->count();
    $missed = $scored->where('spam', true)->where('score', '<', $limit)->count();

    echo "{$limit}: {$hidden} real comments hidden, {$missed} spam missed\n";
}`, about: 'It asks the model once per message, then reuses the scores for every threshold.', in: { text: String.raw`100 comments: 60 real and 40 spam` }, out: { for: '0.9 is the safe choice here', text: String.raw`0.5: 6 real comments hidden, 1 spam missed
0.7: 2 real comments hidden, 3 spam missed
0.9: 0 real comments hidden, 7 spam missed` } }] }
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
{ name: 'Save the summary, don\'t make it in the page', text: String.raw`<p>In a Blade view or a loop, every visit makes a new AI call. The page gets slow, and you pay for the same summary again and again. Save it in a column, as the job above does, and print the column.</p>`, code: [
  { file: 'resources/views/articles/index.blade.php', lang: 'html', src: String.raw`{{-- Bad: one AI call for each article, on every visit --}}
@foreach ($articles as $article)
    <p>{{ Str::of($article->content)->summarize() }}</p>
@endforeach

{{-- Good: reads the saved column --}}
@foreach ($articles as $article)
    <p>{{ $article->summary ?? Str::limit($article->content, 150) }}</p>
@endforeach`, about: 'If the job hasn\'t finished yet, the page shows the first 150 characters.', in: { text: String.raw`A page with 20 articles, visited 100 times` }, out: { for: 'AI calls', text: String.raw`Bad:   2,000, and each page waits for 20 of them
Good:  20 in total, one for each article` } }] },
{ name: 'Link to the full text', text: String.raw`<p>A short summary has to leave things out, and the model decides what. In the first sample, the three-sentence version dropped the rule about sale items, which matters to anyone who bought one.</p>`, code: [
  { file: 'resources/views/articles/card.blade.php', lang: 'html', src: String.raw`<p>{{ $article->summary }}</p>
<p>Short version written by AI. <a href="{{ route('articles.show', $article) }}">Read the full policy</a></p>`, about: 'For rules, prices and dates, show the original words as well.', in: { for: 'The sentence in the full text that the summary left out', text: String.raw`Items bought on sale can't be refunded, but you can exchange them.` }, out: { for: 'What the visitor sees', text: String.raw`Damaged items can be returned within 30 days of delivery. Customers need the order number and a photo of the damage.
Short version written by AI. Read the full policy` } }] },
{ name: 'Summarize very long text in parts', text: String.raw`<p>A model can read only so much at once, and details in the middle of a huge text get lost. Summarize each part, then summarize the summaries. Run it in a queued job, since it makes several calls.</p>`, code: [
  { file: 'Parts first, then the whole', src: String.raw`use Illuminate\Support\Str;

$parts = collect(preg_split('/\n\s*\n/', trim($report)))
    ->chunk(20)
    ->map(fn ($paragraphs) => Str::summarize($paragraphs->implode("\n\n"), sentences: 3));

$summary = Str::summarize($parts->implode("\n\n"), sentences: 4);`, in: { text: String.raw`$report has 60 paragraphs` }, out: { text: String.raw`Paragraphs 1 to 20:   3 sentences
Paragraphs 21 to 40:  3 sentences
Paragraphs 41 to 60:  3 sentences
$summary:             4 sentences, made from those 9` } }] }
      ],
      quiz: [
        { q: 'You need bullet points in your brand\'s tone. What should you use?', a: ['summarize()', 'An agent with its own instructions', 'Reranking'], c: 1, why: 'summarize() has no option for style. An agent gives you full control.' }
      ],
      task: 'Summarize the same article in one, three and six sentences. What disappears first?'
    }
  ]
});
