// 多言語テキスト（ja / en / it / nl / de / es / fr）
export const LANGS = ['ja', 'en', 'it', 'nl', 'de', 'es', 'fr'];

const D = {
  ja: {
    log: '鑑賞記録', sub: '俺の正面を見ろ', score: '得点', combo: 'コンボ', leaves: '葉', master: '師匠',
    catch: '3秒で正面を向け！', start: '鑑賞開始', howtoLink: '遊び方', best: '自己ベスト {n} 点',
    lead: '回転台で次々と流れてくる盆栽をフリックで回し、4拍目の太鼓が鳴る瞬間に<b>正面</b>を向けておけ。',
    endSmall: '盆栽が全部はげました。総合得点', again: 'もう一度', copy: 'コピー', copied: 'コピーしました',
    shareTitle: '結果をシェア', shareMore: 'その他',
    decide: 'これが正面だ！', help: 'フリックで回転・タップで止める（PC は ← → キーでも回せます）',
    level: '第{n}鉢', boss: 'BOSS', bossIntro: '{name}が高速スピンで登場！',
    err: 'ズレ {d}°', god: '神正面', godSub: '0.1度の狂いもない。師匠が涙を流した',
    perfectSub: '完璧な正面。師匠が黙って深く頷いた', goodSub: '悪くないが、やや裏表が逆だ', goodSub2: '悪くないが、やや斜めを向いている',
    badSub: '客人に『お尻』を向けるとは何事か！', badFx: '（盆栽は恥ずかしさのあまり葉を全部落とした）',
    bonus: '10コンボ！ 葉が1枚戻った', timeUp: '時間切れ',
    ranks: ['盆栽見習い', '縁日の植木屋', '盆栽愛好家', '盆栽職人', '盆栽名人'],
    endDetail: '神正面 {g}　PERFECT {p}　GOOD {o}　NOT BAD {nb}　BAD {b}\n最大コンボ {c}　鑑賞した鉢 {n}',
    shareText: '盆栽 俺の正面を見ろ で {s}点！ 称号「{r}」 最大{c}コンボ',
    lines: {
      start: ['俺の正面を見ろ！', '正面はどっちだ？', '根張りを見ろ、根張りを！', '一の枝で分かるだろ！', '立ち上がりを見ろ！', '早くしろ、枯れるぞ'],
      back: ['おい、尻を見るな！', 'そこは背中だ！', '裏から見るな！'],
      perfect: ['…わかってるじゃねえか', 'それだ。それが俺だ', 'ふっ、見事だ'],
      good: ['惜しい、もう一歩だ', 'まあ…許してやる', '横顔もイケてるだろ？'],
      bad: ['見るなぁぁ！', 'は、恥ずかしい…！', 'もうお嫁に行けない…'],
      kengai: ['俺の滝を見ろ！', '断崖から失礼する！'],
      bunjin: ['風流が分かるか？', '余白こそ美だ…']
    },
    sp: { kuromatsu: '黒松', akamatsu: '赤松', goyo: '五葉松', shimpaku: '真柏', momiji: 'もみじ', satsuki: '皐月' },
    st: { moyogi: '模様木', chokkan: '直幹', shakan: '斜幹', sokan: '双幹', kengai: '懸崖', hankengai: '半懸崖', bunjin: '文人木' },
    hTitle: '遊び方', hBack: 'ゲームに戻る', hPlay: 'さっそく遊ぶ',
    hGoal: '目的', hGoalText: '盆栽には必ず「正面」があります。愛好家が最もこだわる、鑑賞の最大のマナーです。回転台に乗って次々と流れてくる盆栽を回し、制限時間（4拍）のうちに正面をこちらへ向けて止めてください。',
    hCtrl: '操作', hCtrlList: ['盆栽を左右にフリック（スワイプ）して回す', 'タップすると回転台をつかんで止まる', '4拍目の太鼓が鳴った瞬間の向きで判定。決定ボタンはありません', 'PC では ← → キーでも回せる（Shift を押しながらで微調整）'],
    hFront: '正面の見極め方', hFrontIntro: '次の手がかりから正面を探します。',
    tip1: '<b>八方根張り</b>　根が四方八方へ力強く張り、特に左右と手前に広がって見える',
    tip2: '<b>幹の立ち上がり</b>　幹が左右にうねって曲がりがよく見え、樹の頭がこちらへ少しお辞儀している',
    tip3: '<b>一の枝の位置</b>　一番下の枝は左右どちらかへ張る。手前へ突き出す「突き枝」はない',
    tip4: '<b>鉢は当てにならない</b>　丸鉢・六角鉢など向きのない鉢ばかり。樹だけで見極めよ',
    hJudge: '判定', hJudgeIntro: '正面からのズレ（角度）で判定します。',
    hBoss: 'ボス戦「懸崖＆文人木」', hBossText: '後半になると、鉢より下まで枝が垂れ下がる「懸崖」や、ヒョロヒョロでどこが正面か素人にはサッパリ分からない「文人木」が高速スピンしながら登場します。タップで回転台をつかんで止め、見極めてください。懸崖は滝のように流れ落ちる幹の横姿が、文人木は幹のうねりが見える向きが正面です。得点は2倍。',
    hLife: '葉（ライフ）', hLifeText: 'BAD を出すと盆栽が葉を全部落とし、葉が1枚減ります。3枚なくなるとゲーム終了。10コンボごとに葉が1枚戻ります。テンポは鉢を重ねるごとに上がっていきます。',
    dgFront: '正面', dgViewer: '鑑賞者', dgFirst: '一の枝', dgRoots: '根張り', dgApex: '頭がお辞儀', dgTop: '真上から見た図'
  },
  en: {
    log: 'Viewing record', sub: 'Look at My Front!', score: 'Score', combo: 'Combo', leaves: 'Leaves', master: 'Master',
    catch: 'Face front in 3 seconds!', start: 'Start viewing', howtoLink: 'How to play', best: 'Personal best: {n}',
    lead: 'Bonsai keep rolling in on a turntable. Flick to spin each one and have its <b>front</b> facing you the moment the 4th drum beat sounds.',
    endSmall: 'Your bonsai are completely bald. Final score', again: 'Play again', copy: 'Copy', copied: 'Copied!',
    shareTitle: 'Share your result', shareMore: 'More',
    decide: 'This is the front!', help: 'Flick to spin · tap to stop (on a PC, the ← → keys also work)',
    level: 'Bonsai #{n}', boss: 'BOSS', bossIntro: '{name} enters spinning at full speed!',
    err: 'Off by {d}°', god: 'DIVINE', godSub: 'Not even 0.1° off. The master wept.',
    perfectSub: 'A perfect front. The master nodded deeply, in silence.', goodSub: 'Not bad, but you are slightly back-to-front.', goodSub2: 'Not bad, but it is facing slightly askew.',
    badSub: 'Showing your guests its BACKSIDE?! How dare you!', badFx: '(The bonsai was so embarrassed it dropped every leaf.)',
    bonus: '10 combo! One leaf grew back', timeUp: "Time's up",
    ranks: ['Bonsai Apprentice', 'Festival Plant Seller', 'Bonsai Enthusiast', 'Bonsai Craftsman', 'Bonsai Grandmaster'],
    endDetail: 'Divine {g}  PERFECT {p}  GOOD {o}  NOT BAD {nb}  BAD {b}\nMax combo {c}  Bonsai viewed {n}',
    shareText: 'I scored {s} in BONSAI: Look at My Front! Title: "{r}", max combo {c}',
    lines: {
      start: ['Look at my front!', 'Which way is my front?', 'Check my nebari, my roots!', 'My first branch says it all!', 'Look at how my trunk rises!', 'Hurry up, I am wilting!'],
      back: ["Hey, don't stare at my butt!", "That's my back!", 'Not from behind!'],
      perfect: ['...You get it.', "That's it. That's the real me.", 'Hmph. Splendid.'],
      good: ['Close, one more step!', 'Well... I will allow it.', 'My profile is cool too, right?'],
      bad: ["Don't loooook!", 'S-so embarrassing...!', 'I can never show my face again...'],
      kengai: ['Behold my waterfall!', 'Pardon me, coming down the cliff!'],
      bunjin: ['Do you understand elegance?', 'Empty space is beauty...']
    },
    sp: { kuromatsu: 'Japanese black pine', akamatsu: 'Japanese red pine', goyo: 'Japanese white pine', shimpaku: 'Shimpaku juniper', momiji: 'Japanese maple', satsuki: 'Satsuki azalea' },
    st: { moyogi: 'Moyogi (informal upright)', chokkan: 'Chokkan (formal upright)', shakan: 'Shakan (slanting)', sokan: 'Sokan (twin trunk)', kengai: 'Kengai (cascade)', hankengai: 'Han-kengai (semi-cascade)', bunjin: 'Bunjin (literati)' },
    hTitle: 'How to play', hBack: 'Back to the game', hPlay: 'Play now',
    hGoal: 'Goal', hGoalText: 'Every bonsai has a "front". Showing it properly is the first rule of bonsai etiquette, and the thing enthusiasts care about most. Spin each bonsai that rolls in on the turntable and stop it facing you before time (4 beats) runs out.',
    hCtrl: 'Controls', hCtrlList: ['Flick (swipe) the bonsai left or right to spin it', 'Tap to grab the turntable and stop it', 'The angle at the moment of the 4th drum beat is judged. There is no confirm button', 'On a PC, the ← → keys also spin it (hold Shift to fine-tune)'],
    hFront: 'How to find the front', hFrontIntro: 'Look for these clues.',
    tip1: '<b>Happō-nebari (root spread)</b> roots spread strongly in every direction, most visibly to the left, right and towards you',
    tip2: '<b>Tachiagari (trunk rise)</b> the curves of the trunk are clearly visible and the apex bows slightly towards you',
    tip3: '<b>Ichi-no-eda (first branch)</b> the lowest branch reaches to the left or right, never straight at the viewer',
    tip4: '<b>Don\'t trust the pot</b> every pot is round or hexagonal, with no front of its own. Judge by the tree alone',
    hJudge: 'Judgement', hJudgeIntro: 'You are judged by how many degrees you are off the true front.',
    hBoss: 'Boss rounds: Kengai & Bunjin', hBossText: 'Later on, a Kengai (cascade) whose branches hang below the pot, or a skinny Bunjin (literati) whose front baffles any amateur, arrives spinning at high speed. Tap to grab the turntable, then find the front. For a Kengai, the front shows the cascade in profile; for a Bunjin, the front shows the curves of its trunk. Bosses score double.',
    hLife: 'Leaves (lives)', hLifeText: 'A BAD makes the bonsai drop all its leaves, and you lose one leaf. Lose all 3 and the game is over. Every 10-combo grows one leaf back. The tempo rises with every pot.',
    dgFront: 'Front', dgViewer: 'Viewer', dgFirst: 'First branch', dgRoots: 'Roots', dgApex: 'Apex bows', dgTop: 'Seen from above'
  },
  it: {
    log: 'Registro', sub: 'Guardami di fronte!', score: 'Punti', combo: 'Combo', leaves: 'Foglie', master: 'Maestro',
    catch: 'Al fronte in 3 secondi!', start: 'Inizia', howtoLink: 'Come si gioca', best: 'Record personale: {n}',
    lead: 'I bonsai arrivano uno dopo l\'altro su un piatto girevole. Falli girare con un colpo di dito e fai in modo che il <b>fronte</b> sia rivolto a te al 4° colpo di tamburo.',
    endSmall: 'I tuoi bonsai sono rimasti senza foglie. Punteggio finale', again: 'Gioca ancora', copy: 'Copia', copied: 'Copiato!',
    shareTitle: 'Condividi il risultato', shareMore: 'Altro',
    decide: 'Questo è il fronte!', help: 'Scorri per ruotare · tocca per fermare (su PC funzionano anche i tasti ← →)',
    level: 'Bonsai n. {n}', boss: 'BOSS', bossIntro: 'Arriva {name} girando a tutta velocità!',
    err: 'Scarto {d}°', god: 'DIVINO', godSub: 'Nemmeno 0,1° di errore. Il maestro piange.',
    perfectSub: 'Fronte perfetto. Il maestro annuisce profondamente, in silenzio.', goodSub: 'Non male, ma è un po\' al contrario.', goodSub2: 'Non male, ma è un po\' di sbieco.',
    badSub: 'Mostrare il SEDERE agli ospiti?! Che vergogna!', badFx: '(Il bonsai, per la vergogna, ha perso tutte le foglie.)',
    bonus: '10 combo! È ricresciuta una foglia', timeUp: 'Tempo scaduto',
    ranks: ['Apprendista bonsai', 'Venditore di piante alla sagra', 'Appassionato di bonsai', 'Artigiano del bonsai', 'Gran maestro del bonsai'],
    endDetail: 'Divino {g}  PERFECT {p}  GOOD {o}  NOT BAD {nb}  BAD {b}\nCombo massima {c}  Bonsai osservati {n}',
    shareText: 'Ho fatto {s} punti a BONSAI: Guardami di fronte! Titolo: "{r}", combo massima {c}',
    lines: {
      start: ['Guardami di fronte!', 'Da che parte è il mio fronte?', 'Guarda il nebari, le radici!', 'Il primo ramo dice tutto!', 'Guarda come sale il tronco!', 'Sbrigati, sto appassendo!'],
      back: ['Ehi, non guardarmi il sedere!', 'Quella è la mia schiena!', 'Non da dietro!'],
      perfect: ['...Hai capito.', 'Ecco. Questo sono io.', 'Hmm. Splendido.'],
      good: ['Quasi, ancora un passo!', 'Va bene... te la concedo.', 'Anche il mio profilo è bello, no?'],
      bad: ['Non guardareee!', 'C-che vergogna...!', 'Non potrò più farmi vedere...'],
      kengai: ['Ammira la mia cascata!', 'Permesso, scendo dalla scogliera!'],
      bunjin: ['Capisci l\'eleganza?', 'Il vuoto è bellezza...']
    },
    sp: { kuromatsu: 'Pino nero giapponese', akamatsu: 'Pino rosso giapponese', goyo: 'Pino bianco giapponese', shimpaku: 'Ginepro shimpaku', momiji: 'Acero giapponese', satsuki: 'Azalea satsuki' },
    st: { moyogi: 'Moyogi (eretto informale)', chokkan: 'Chokkan (eretto formale)', shakan: 'Shakan (inclinato)', sokan: 'Sokan (tronco doppio)', kengai: 'Kengai (cascata)', hankengai: 'Han-kengai (semicascata)', bunjin: 'Bunjin (letterato)' },
    hTitle: 'Come si gioca', hBack: 'Torna al gioco', hPlay: 'Gioca ora',
    hGoal: 'Obiettivo', hGoalText: 'Ogni bonsai ha un "fronte". Mostrarlo correttamente è la prima regola del galateo del bonsai, ed è ciò a cui gli appassionati tengono di più. Fai girare ogni bonsai che arriva sul piatto e fermalo rivolto verso di te prima che scada il tempo (4 battiti).',
    hCtrl: 'Comandi', hCtrlList: ['Scorri il bonsai a sinistra o a destra per farlo girare', 'Tocca per afferrare il piatto e fermarlo', 'Viene giudicato l\'angolo al momento del 4° colpo di tamburo. Non c\'è un pulsante di conferma', 'Su PC puoi ruotare anche con i tasti ← → (tieni premuto Shift per la regolazione fine)'],
    hFront: 'Come trovare il fronte', hFrontIntro: 'Cerca questi indizi.',
    tip1: '<b>Happō-nebari (radici)</b> le radici si allargano con forza in ogni direzione, soprattutto a sinistra, a destra e verso di te',
    tip2: '<b>Tachiagari (salita del tronco)</b> le curve del tronco si vedono bene e l\'apice si inchina leggermente verso di te',
    tip3: '<b>Ichi-no-eda (primo ramo)</b> il ramo più basso va a sinistra o a destra, mai dritto verso chi guarda',
    tip4: '<b>Non fidarti del vaso</b> i vasi sono tutti rotondi o esagonali, senza un fronte. Giudica solo dall\'albero',
    hJudge: 'Giudizio', hJudgeIntro: 'Vieni giudicato in base ai gradi di scarto dal vero fronte.',
    hBoss: 'Boss: Kengai e Bunjin', hBossText: 'Più avanti arrivano, girando ad alta velocità, un Kengai (cascata) con i rami che scendono sotto il vaso o un esile Bunjin (letterato) il cui fronte confonde qualunque principiante. Tocca per afferrare il piatto e trova il fronte. Nel Kengai il fronte mostra la cascata di profilo; nel Bunjin mostra le curve del tronco. I boss valgono doppio.',
    hLife: 'Foglie (vite)', hLifeText: 'Con un BAD il bonsai perde tutte le foglie e tu perdi una foglia. Perse tutte e 3, la partita finisce. Ogni 10 combo ricresce una foglia. Il ritmo aumenta a ogni vaso.',
    dgFront: 'Fronte', dgViewer: 'Osservatore', dgFirst: 'Primo ramo', dgRoots: 'Radici', dgApex: 'Apice inchinato', dgTop: 'Visto dall\'alto'
  },
  nl: {
    log: 'Overzicht', sub: 'Kijk me recht aan!', score: 'Score', combo: 'Combo', leaves: 'Blad', master: 'Meester',
    catch: 'Binnen 3 seconden naar voren!', start: 'Start', howtoLink: 'Speluitleg', best: 'Persoonlijk record: {n}',
    lead: 'Bonsai komen één voor één binnen op een draaischijf. Geef ze een zwiep en zorg dat de <b>voorkant</b> naar je toe staat op het moment van de 4e trommelslag.',
    endSmall: 'Je bonsai zijn helemaal kaal. Eindscore', again: 'Opnieuw', copy: 'Kopiëren', copied: 'Gekopieerd!',
    shareTitle: 'Deel je resultaat', shareMore: 'Meer',
    decide: 'Dit is de voorkant!', help: 'Veeg om te draaien · tik om te stoppen (op een pc werken ook de toetsen ← →)',
    level: 'Bonsai #{n}', boss: 'BAAS', bossIntro: '{name} komt op topsnelheid binnendraaien!',
    err: 'Afwijking {d}°', god: 'GODDELIJK', godSub: 'Geen 0,1° ernaast. De meester huilt.',
    perfectSub: 'Perfecte voorkant. De meester knikt diep, zonder een woord.', goodSub: 'Niet slecht, maar een beetje achterstevoren.', goodSub2: 'Niet slecht, maar hij staat een beetje scheef.',
    badSub: 'Je gasten de KONT laten zien?! Schandalig!', badFx: '(De bonsai schaamde zich zo dat hij al zijn blad liet vallen.)',
    bonus: '10 combo! Er is een blad teruggegroeid', timeUp: 'Tijd is om',
    ranks: ['Bonsai-leerling', 'Plantenverkoper op de kermis', 'Bonsai-liefhebber', 'Bonsai-vakman', 'Bonsai-grootmeester'],
    endDetail: 'Goddelijk {g}  PERFECT {p}  GOOD {o}  NOT BAD {nb}  BAD {b}\nHoogste combo {c}  Bekeken bonsai {n}',
    shareText: 'Ik scoorde {s} in BONSAI: Kijk me recht aan! Titel: "{r}", hoogste combo {c}',
    lines: {
      start: ['Kijk me recht aan!', 'Waar is mijn voorkant?', 'Kijk naar mijn nebari, mijn wortels!', 'Mijn eerste tak zegt genoeg!', 'Kijk hoe mijn stam oprijst!', 'Schiet op, ik verwelk!'],
      back: ['Hé, niet naar mijn kont staren!', 'Dat is mijn rug!', 'Niet van achteren!'],
      perfect: ['...Jij snapt het.', 'Precies. Dat ben ik.', 'Hm. Prachtig.'],
      good: ['Bijna, nog één stapje!', 'Nou... vooruit dan.', 'Mijn profiel is ook mooi, toch?'],
      bad: ['Niet kijkeeen!', 'W-wat gênant...!', 'Ik durf me nooit meer te vertonen...'],
      kengai: ['Aanschouw mijn waterval!', 'Pardon, ik kom van de rots af!'],
      bunjin: ['Begrijp jij elegantie?', 'Leegte is schoonheid...']
    },
    sp: { kuromatsu: 'Japanse zwarte den', akamatsu: 'Japanse rode den', goyo: 'Japanse witte den', shimpaku: 'Shimpaku-jeneverbes', momiji: 'Japanse esdoorn', satsuki: 'Satsuki-azalea' },
    st: { moyogi: 'Moyogi (informeel rechtop)', chokkan: 'Chokkan (formeel rechtop)', shakan: 'Shakan (schuin)', sokan: 'Sokan (dubbele stam)', kengai: 'Kengai (cascade)', hankengai: 'Han-kengai (halve cascade)', bunjin: 'Bunjin (literati)' },
    hTitle: 'Speluitleg', hBack: 'Terug naar het spel', hPlay: 'Nu spelen',
    hGoal: 'Doel', hGoalText: 'Elke bonsai heeft een "voorkant". Die netjes tonen is de belangrijkste etiquetteregel van bonsai, en waar liefhebbers het meest om geven. Draai elke bonsai die op de draaischijf binnenkomt en stop hem met de voorkant naar je toe voordat de tijd (4 tellen) om is.',
    hCtrl: 'Besturing', hCtrlList: ['Veeg de bonsai naar links of rechts om te draaien', 'Tik om de draaischijf vast te pakken en te stoppen', 'De hoek op het moment van de 4e trommelslag wordt beoordeeld. Er is geen bevestigingsknop', 'Op een pc kun je ook draaien met ← → (houd Shift ingedrukt voor fijnafstelling)'],
    hFront: 'Zo vind je de voorkant', hFrontIntro: 'Let op deze aanwijzingen.',
    tip1: '<b>Happō-nebari (wortelvoet)</b> de wortels spreiden zich krachtig in alle richtingen, het duidelijkst naar links, rechts en naar jou toe',
    tip2: '<b>Tachiagari (opgaande stam)</b> de bochten van de stam zijn goed zichtbaar en de top buigt licht naar je toe',
    tip3: '<b>Ichi-no-eda (eerste tak)</b> de laagste tak gaat naar links of rechts, nooit recht op de kijker af',
    tip4: '<b>Vertrouw de pot niet</b> alle potten zijn rond of zeshoekig, zonder eigen voorkant. Beoordeel alleen de boom',
    hJudge: 'Beoordeling', hJudgeIntro: 'Je wordt beoordeeld op hoeveel graden je naast de echte voorkant zit.',
    hBoss: 'Baasrondes: Kengai & Bunjin', hBossText: 'Later komt er razendsnel draaiend een Kengai (cascade) waarvan de takken onder de pot hangen, of een spichtige Bunjin (literati) waarvan elke leek de voorkant kwijt is. Tik om de draaischijf te pakken en zoek de voorkant. Bij een Kengai zie je de cascade van opzij; bij een Bunjin zie je de bochten van de stam. Bazen tellen dubbel.',
    hLife: 'Blad (levens)', hLifeText: 'Bij een BAD laat de bonsai al zijn blad vallen en verlies je één blad. Ben je alle 3 kwijt, dan is het spel voorbij. Elke 10-combo groeit er een blad terug. Het tempo stijgt met elke pot.',
    dgFront: 'Voorkant', dgViewer: 'Kijker', dgFirst: 'Eerste tak', dgRoots: 'Wortels', dgApex: 'Top buigt', dgTop: 'Van bovenaf gezien'
  },
  de: {
    log: 'Betrachtungsprotokoll', sub: 'Sieh mich von vorne an!', score: 'Punkte', combo: 'Combo', leaves: 'Blätter', master: 'Meister',
    catch: 'In 3 Sekunden zur Front!', start: 'Betrachtung starten', howtoLink: 'Spielanleitung', best: 'Persönlicher Rekord: {n}',
    lead: 'Auf einer Drehscheibe rollt ein Bonsai nach dem anderen heran. Dreh ihn mit einem Wisch, sodass seine <b>Front</b> beim 4. Trommelschlag zu dir zeigt.',
    endSmall: 'Deine Bonsai sind völlig kahl. Endstand', again: 'Nochmal', copy: 'Kopieren', copied: 'Kopiert!',
    shareTitle: 'Ergebnis teilen', shareMore: 'Mehr',
    decide: 'Das ist die Front!', help: 'Wischen zum Drehen · Tippen zum Stoppen (am PC gehen auch die Tasten ← →)',
    level: 'Bonsai Nr. {n}', boss: 'BOSS', bossIntro: '{name} rauscht mit Vollgas drehend herein!',
    err: 'Abweichung {d}°', god: 'GÖTTLICH', godSub: 'Nicht mal 0,1° daneben. Der Meister weint.',
    perfectSub: 'Perfekte Front. Der Meister nickt schweigend und tief.', goodSub: 'Nicht schlecht, aber etwas verkehrt herum.', goodSub2: 'Nicht schlecht, aber etwas schräg ausgerichtet.',
    badSub: 'Den Gästen den HINTERN zeigen?! Unerhört!', badFx: '(Der Bonsai schämte sich so sehr, dass er alle Blätter abwarf.)',
    bonus: '10er-Combo! Ein Blatt ist nachgewachsen', timeUp: 'Zeit abgelaufen',
    ranks: ['Bonsai-Lehrling', 'Pflanzenhändler vom Volksfest', 'Bonsai-Liebhaber', 'Bonsai-Handwerker', 'Bonsai-Großmeister'],
    endDetail: 'Göttlich {g}  PERFECT {p}  GOOD {o}  NOT BAD {nb}  BAD {b}\nMax. Combo {c}  Betrachtete Bonsai {n}',
    shareText: 'Ich habe {s} Punkte in BONSAI: Sieh mich von vorne an! Titel: „{r}“, max. Combo {c}',
    lines: {
      start: ['Sieh mich von vorne an!', 'Wo ist meine Front?', 'Schau auf mein Nebari, die Wurzeln!', 'Mein erster Ast verrät alles!', 'Sieh, wie mein Stamm aufsteigt!', 'Beeil dich, ich welke!'],
      back: ['He, starr nicht auf meinen Hintern!', 'Das ist mein Rücken!', 'Nicht von hinten!'],
      perfect: ['...Du hast es verstanden.', 'Genau. Das bin ich.', 'Hm. Prächtig.'],
      good: ['Knapp, noch ein Stück!', 'Na gut... ausnahmsweise.', 'Mein Profil ist auch cool, oder?'],
      bad: ['Nicht hinseheeen!', 'W-wie peinlich...!', 'Ich kann mich nie wieder blicken lassen...'],
      kengai: ['Bestaune meinen Wasserfall!', 'Verzeihung, ich komme die Klippe herunter!'],
      bunjin: ['Verstehst du Eleganz?', 'Leere ist Schönheit...']
    },
    sp: { kuromatsu: 'Japanische Schwarzkiefer', akamatsu: 'Japanische Rotkiefer', goyo: 'Mädchenkiefer', shimpaku: 'Shimpaku-Wacholder', momiji: 'Fächerahorn', satsuki: 'Satsuki-Azalee' },
    st: { moyogi: 'Moyogi (frei aufrecht)', chokkan: 'Chokkan (streng aufrecht)', shakan: 'Shakan (geneigt)', sokan: 'Sokan (Zwillingsstamm)', kengai: 'Kengai (Kaskade)', hankengai: 'Han-Kengai (Halbkaskade)', bunjin: 'Bunjin (Literatenform)' },
    hTitle: 'Spielanleitung', hBack: 'Zurück zum Spiel', hPlay: 'Jetzt spielen',
    hGoal: 'Ziel', hGoalText: 'Jeder Bonsai hat eine „Front“. Sie richtig zu zeigen, ist die oberste Regel der Bonsai-Etikette und das, worauf Liebhaber am meisten achten. Dreh jeden Bonsai, der auf der Drehscheibe hereinkommt, und stopp ihn mit der Front zu dir, bevor die Zeit (4 Schläge) abläuft.',
    hCtrl: 'Steuerung', hCtrlList: ['Wisch den Bonsai nach links oder rechts, um ihn zu drehen', 'Tippen, um die Drehscheibe zu greifen und anzuhalten', 'Bewertet wird der Winkel im Moment des 4. Trommelschlags. Eine Bestätigungstaste gibt es nicht', 'Am PC kannst du auch mit ← → drehen (Shift gedrückt halten zum Feinjustieren)'],
    hFront: 'So findest du die Front', hFrontIntro: 'Achte auf diese Hinweise.',
    tip1: '<b>Happō-Nebari (Wurzelansatz)</b> die Wurzeln breiten sich kräftig in alle Richtungen aus, am deutlichsten nach links, rechts und zu dir hin',
    tip2: '<b>Tachiagari (Stammaufstieg)</b> die Biegungen des Stamms sind gut zu sehen und die Spitze neigt sich leicht zu dir',
    tip3: '<b>Ichi-no-eda (erster Ast)</b> der unterste Ast geht nach links oder rechts, nie direkt auf den Betrachter zu',
    tip4: '<b>Trau der Schale nicht</b> alle Schalen sind rund oder sechseckig und haben keine eigene Front. Urteile nur nach dem Baum',
    hJudge: 'Bewertung', hJudgeIntro: 'Bewertet wird, um wie viel Grad du von der echten Front abweichst.',
    hBoss: 'Bosskämpfe: Kengai & Bunjin', hBossText: 'Später rauschen mit hoher Drehzahl ein Kengai (Kaskade), dessen Äste unter die Schale hängen, oder ein dürrer Bunjin (Literatenform) herein, bei dem jeder Laie die Front verzweifelt sucht. Tippe, um die Drehscheibe zu greifen, und finde die Front. Beim Kengai zeigt die Front die Kaskade im Profil, beim Bunjin die Biegungen des Stamms. Bosse zählen doppelt.',
    hLife: 'Blätter (Leben)', hLifeText: 'Bei einem BAD wirft der Bonsai alle Blätter ab und du verlierst ein Blatt. Sind alle 3 weg, ist das Spiel vorbei. Jede 10er-Combo lässt ein Blatt nachwachsen. Das Tempo steigt mit jeder Schale.',
    dgFront: 'Front', dgViewer: 'Betrachter', dgFirst: 'Erster Ast', dgRoots: 'Wurzeln', dgApex: 'Spitze neigt sich', dgTop: 'Von oben gesehen'
  },
  es: {
    log: 'Registro', sub: '¡Mírame de frente!', score: 'Puntos', combo: 'Combo', leaves: 'Hojas', master: 'Maestro',
    catch: '¡De frente en 3 segundos!', start: 'Empezar', howtoLink: 'Cómo jugar', best: 'Récord personal: {n}',
    lead: 'Los bonsáis llegan uno tras otro sobre una plataforma giratoria. Hazlos girar con un toque y deja su <b>frente</b> mirando hacia ti en el instante del 4.º golpe de tambor.',
    endSmall: 'Tus bonsáis se han quedado calvos. Puntuación final', again: 'Jugar otra vez', copy: 'Copiar', copied: '¡Copiado!',
    shareTitle: 'Comparte tu resultado', shareMore: 'Más',
    decide: '¡Este es el frente!', help: 'Desliza para girar · toca para parar (en PC también funcionan las teclas ← →)',
    level: 'Bonsái n.º {n}', boss: 'JEFE', bossIntro: '¡{name} entra girando a toda velocidad!',
    err: 'Desvío {d}°', god: 'DIVINO', godSub: 'Ni 0,1° de error. El maestro llora.',
    perfectSub: 'Frente perfecto. El maestro asiente profundamente, en silencio.', goodSub: 'No está mal, pero está un poco del revés.', goodSub2: 'No está mal, pero mira un poco de lado.',
    badSub: '¡¿Enseñar el TRASERO a los invitados?! ¡Qué vergüenza!', badFx: '(El bonsái pasó tanta vergüenza que se le cayeron todas las hojas.)',
    bonus: '¡10 combo! Ha vuelto a crecer una hoja', timeUp: 'Se acabó el tiempo',
    ranks: ['Aprendiz de bonsái', 'Vendedor de plantas de feria', 'Aficionado al bonsái', 'Artesano del bonsái', 'Gran maestro del bonsái'],
    endDetail: 'Divino {g}  PERFECT {p}  GOOD {o}  NOT BAD {nb}  BAD {b}\nCombo máximo {c}  Bonsáis vistos {n}',
    shareText: '¡He sacado {s} puntos en BONSAI: Mírame de frente! Título: «{r}», combo máximo {c}',
    lines: {
      start: ['¡Mírame de frente!', '¿Dónde está mi frente?', '¡Mira mi nebari, mis raíces!', '¡Mi primera rama lo dice todo!', '¡Mira cómo sube mi tronco!', '¡Date prisa, que me marchito!'],
      back: ['¡Oye, no me mires el trasero!', '¡Esa es mi espalda!', '¡Por detrás no!'],
      perfect: ['...Lo has entendido.', 'Eso es. Ese soy yo.', 'Hmm. Espléndido.'],
      good: ['¡Casi, un pasito más!', 'Bueno... te lo perdono.', 'Mi perfil también es guapo, ¿no?'],
      bad: ['¡No mireees!', '¡Q-qué vergüenza...!', 'Ya no podré dar la cara...'],
      kengai: ['¡Contempla mi cascada!', '¡Con permiso, bajo por el acantilado!'],
      bunjin: ['¿Entiendes la elegancia?', 'El vacío es belleza...']
    },
    sp: { kuromatsu: 'Pino negro japonés', akamatsu: 'Pino rojo japonés', goyo: 'Pino blanco japonés', shimpaku: 'Enebro shimpaku', momiji: 'Arce japonés', satsuki: 'Azalea satsuki' },
    st: { moyogi: 'Moyogi (vertical informal)', chokkan: 'Chokkan (vertical formal)', shakan: 'Shakan (inclinado)', sokan: 'Sokan (tronco doble)', kengai: 'Kengai (cascada)', hankengai: 'Han-kengai (semicascada)', bunjin: 'Bunjin (literati)' },
    hTitle: 'Cómo jugar', hBack: 'Volver al juego', hPlay: 'Jugar ahora',
    hGoal: 'Objetivo', hGoalText: 'Todo bonsái tiene un "frente". Mostrarlo bien es la primera regla de etiqueta del bonsái y lo que más cuidan los aficionados. Gira cada bonsái que llega en la plataforma y detenlo mirando hacia ti antes de que se acabe el tiempo (4 tiempos).',
    hCtrl: 'Controles', hCtrlList: ['Desliza el bonsái a izquierda o derecha para girarlo', 'Toca para agarrar la plataforma y detenerla', 'Se juzga el ángulo en el instante del 4.º golpe de tambor. No hay botón de confirmar', 'En PC también puedes girar con ← → (mantén Mayús para ajuste fino)'],
    hFront: 'Cómo encontrar el frente', hFrontIntro: 'Busca estas pistas.',
    tip1: '<b>Happō-nebari (raíces)</b> las raíces se extienden con fuerza en todas direcciones, sobre todo a izquierda, derecha y hacia ti',
    tip2: '<b>Tachiagari (arranque del tronco)</b> las curvas del tronco se ven claramente y el ápice se inclina un poco hacia ti',
    tip3: '<b>Ichi-no-eda (primera rama)</b> la rama más baja va a izquierda o derecha, nunca directa hacia quien mira',
    tip4: '<b>No te fíes de la maceta</b> todas son redondas o hexagonales, sin frente propio. Juzga solo por el árbol',
    hJudge: 'Puntuación', hJudgeIntro: 'Se te juzga por cuántos grados te desvías del frente real.',
    hBoss: 'Jefes: Kengai y Bunjin', hBossText: 'Más adelante llegan girando a gran velocidad un Kengai (cascada) cuyas ramas cuelgan por debajo de la maceta, o un flaco Bunjin (literati) cuyo frente desconcierta a cualquier novato. Toca para agarrar la plataforma y encuentra el frente. En el Kengai, el frente muestra la cascada de perfil; en el Bunjin, las curvas del tronco. Los jefes puntúan doble.',
    hLife: 'Hojas (vidas)', hLifeText: 'Con un BAD el bonsái pierde todas sus hojas y tú pierdes una hoja. Si pierdes las 3, se acaba la partida. Cada 10 combo vuelve a crecer una hoja. El ritmo sube con cada maceta.',
    dgFront: 'Frente', dgViewer: 'Observador', dgFirst: 'Primera rama', dgRoots: 'Raíces', dgApex: 'El ápice se inclina', dgTop: 'Visto desde arriba'
  },
  fr: {
    log: 'Carnet de contemplation', sub: 'Regarde-moi de face !', score: 'Score', combo: 'Combo', leaves: 'Feuilles', master: 'Maître',
    catch: 'De face en 3 secondes !', start: 'Commencer', howtoLink: 'Comment jouer', best: 'Record personnel : {n}',
    lead: 'Les bonsaïs arrivent un à un sur un plateau tournant. Faites-les tourner d\'un glissement pour que leur <b>face</b> soit tournée vers vous au 4<sup>e</sup> coup de tambour.',
    endSmall: 'Vos bonsaïs sont complètement dégarnis. Score final', again: 'Rejouer', copy: 'Copier', copied: 'Copié !',
    shareTitle: 'Partager le résultat', shareMore: 'Plus',
    decide: 'Voici la face !', help: 'Glissez pour tourner · touchez pour arrêter (sur PC, les touches ← → marchent aussi)',
    level: 'Bonsaï n° {n}', boss: 'BOSS', bossIntro: '{name} arrive en tournant à toute vitesse !',
    err: 'Écart de {d}°', god: 'DIVIN', godSub: 'Pas même 0,1° d\'écart. Le maître a versé une larme.',
    perfectSub: 'Une face parfaite. Le maître a hoché la tête en silence.', goodSub: 'Pas mal, mais il est un peu de dos.', goodSub2: 'Pas mal, mais il est un peu de biais.',
    badSub: 'Montrer son DERRIÈRE à vos invités ?! Quelle audace !', badFx: '(Le bonsaï a eu si honte qu\'il a perdu toutes ses feuilles.)',
    bonus: '10 combos ! Une feuille a repoussé', timeUp: 'Temps écoulé',
    ranks: ['Apprenti bonsaï', 'Marchand de plantes de foire', 'Amateur de bonsaï', 'Artisan du bonsaï', 'Grand maître du bonsaï'],
    endDetail: 'Divin {g}  PERFECT {p}  GOOD {o}  NOT BAD {nb}  BAD {b}\nCombo max {c}  Bonsaïs contemplés {n}',
    shareText: 'J\'ai fait {s} points à BONSAÏ : Regarde-moi de face ! Titre : « {r} », combo max {c}',
    lines: {
      start: ['Regarde-moi de face !', 'Où est ma face ?', 'Regarde mes racines !', 'Ma première branche dit tout !', 'Regarde comme mon tronc s\'élève !', 'Vite, je fane !'],
      back: ['Hé, ne regarde pas mes fesses !', 'Ça, c\'est mon dos !', 'Pas par-derrière !'],
      perfect: ['…Tu as compris.', 'C\'est ça. C\'est le vrai moi.', 'Hmph. Splendide.'],
      good: ['Presque, encore un effort !', 'Bon… ça ira.', 'Mon profil est pas mal non plus, hein ?'],
      bad: ['Ne regarde paaas !', 'Q-quelle honte… !', 'Je n\'oserai plus me montrer…'],
      kengai: ['Admire ma cascade !', 'Pardon, je descends la falaise !'],
      bunjin: ['Comprends-tu l\'élégance ?', 'Le vide, c\'est la beauté…']
    },
    sp: { kuromatsu: 'Pin noir du Japon', akamatsu: 'Pin rouge du Japon', goyo: 'Pin blanc du Japon', shimpaku: 'Genévrier shimpaku', momiji: 'Érable du Japon', satsuki: 'Azalée satsuki' },
    st: { moyogi: 'Moyogi (droit informel)', chokkan: 'Chokkan (droit formel)', shakan: 'Shakan (penché)', sokan: 'Sokan (double tronc)', kengai: 'Kengai (cascade)', hankengai: 'Han-kengai (semi-cascade)', bunjin: 'Bunjin (lettré)' },
    hTitle: 'Comment jouer', hBack: 'Retour au jeu', hPlay: 'Jouer',
    hGoal: 'But', hGoalText: 'Chaque bonsaï a une « face ». La présenter correctement est la première règle de l\'étiquette du bonsaï, et ce qui compte le plus pour les amateurs. Faites tourner chaque bonsaï qui arrive sur le plateau et arrêtez-le face à vous avant la fin du temps (4 temps).',
    hCtrl: 'Commandes', hCtrlList: ['Glissez le bonsaï vers la gauche ou la droite pour le faire tourner', 'Touchez pour attraper le plateau et l\'arrêter', 'L\'angle est jugé au moment du 4e coup de tambour. Il n\'y a pas de bouton de validation', 'Sur PC, les touches ← → le font aussi tourner (maintenez Maj pour affiner)'],
    hFront: 'Comment trouver la face', hFrontIntro: 'Cherchez ces indices.',
    tip1: '<b>Happō-nebari (étalement des racines)</b> les racines s\'étalent fortement dans toutes les directions, surtout à gauche, à droite et vers vous',
    tip2: '<b>Tachiagari (départ du tronc)</b> les courbes du tronc sont bien visibles et la tête s\'incline légèrement vers vous',
    tip3: '<b>Ichi-no-eda (première branche)</b> la branche la plus basse part à gauche ou à droite, jamais droit vers l\'observateur',
    tip4: '<b>Ne vous fiez pas au pot</b> les pots sont ronds ou hexagonaux et n\'ont pas de face. Jugez uniquement d\'après l\'arbre',
    hJudge: 'Jugement', hJudgeIntro: 'Vous êtes jugé sur le nombre de degrés d\'écart avec la vraie face.',
    hBoss: 'Manches boss : Kengai et Bunjin', hBossText: 'Plus tard arrivent en tournant à toute vitesse un Kengai (cascade) dont les branches pendent sous le pot, ou un Bunjin (lettré) élancé dont la face déroute tout amateur. Touchez pour attraper le plateau, puis trouvez la face. Pour un Kengai, la face montre la cascade de profil ; pour un Bunjin, elle montre les courbes du tronc. Les boss rapportent le double.',
    hLife: 'Feuilles (vies)', hLifeText: 'Un BAD fait tomber toutes les feuilles du bonsaï, et vous perdez une feuille. Perdez les 3 et la partie est finie. Tous les 10 combos, une feuille repousse. Le tempo augmente à chaque pot.',
    dgFront: 'Face', dgViewer: 'Observateur', dgFirst: 'Première branche', dgRoots: 'Racines', dgApex: 'La tête s\'incline', dgTop: 'Vu du dessus'
  }
};

// アプリ（Android）版で使う文言：一時停止・広告を見てやり直す・シェア・プライバシーポリシー
const APP_TEXT = {
  ja: { paused: '一時停止中', resume: '再開', toTitle: 'タイトルへ', share: 'シェアする', privacy: 'プライバシーポリシー', adPrivacy: '広告の設定',
    redoQ: 'この鉢をやり直しますか？', redoWatch: '広告を見てやり直す', redoNext: '次へ進む', redoNote: 'やり直しは1ゲーム{m}回まで（残り{n}回）', redoUsed: 'やり直し{n}回' },
  en: { paused: 'Paused', resume: 'Resume', toTitle: 'Title', share: 'Share', privacy: 'Privacy Policy', adPrivacy: 'Ad settings',
    redoQ: 'Try this pot again?', redoWatch: 'Watch an ad to retry', redoNext: 'Continue', redoNote: 'Up to {m} retries per game ({n} left)', redoUsed: '{n} retries' },
  it: { paused: 'In pausa', resume: 'Riprendi', toTitle: 'Titolo', share: 'Condividi', privacy: 'Informativa sulla privacy', adPrivacy: 'Impostazioni annunci',
    redoQ: 'Riprovare questo vaso?', redoWatch: 'Guarda un annuncio per riprovare', redoNext: 'Continua', redoNote: 'Fino a {m} tentativi per partita (ne restano {n})', redoUsed: '{n} tentativi extra' },
  nl: { paused: 'Gepauzeerd', resume: 'Hervatten', toTitle: 'Titel', share: 'Delen', privacy: 'Privacybeleid', adPrivacy: 'Advertentie-instellingen',
    redoQ: 'Deze pot opnieuw proberen?', redoWatch: 'Bekijk een advertentie om het opnieuw te proberen', redoNext: 'Doorgaan', redoNote: 'Maximaal {m} keer per spel (nog {n})', redoUsed: '{n} keer opnieuw' },
  de: { paused: 'Pause', resume: 'Weiter', toTitle: 'Titel', share: 'Teilen', privacy: 'Datenschutzerklärung', adPrivacy: 'Werbeeinstellungen',
    redoQ: 'Diesen Topf noch einmal?', redoWatch: 'Werbung ansehen und wiederholen', redoNext: 'Weiter', redoNote: 'Bis zu {m}-mal pro Spiel (noch {n})', redoUsed: '{n}× wiederholt' },
  es: { paused: 'En pausa', resume: 'Reanudar', toTitle: 'Título', share: 'Compartir', privacy: 'Política de privacidad', adPrivacy: 'Configuración de anuncios',
    redoQ: '¿Repetir esta maceta?', redoWatch: 'Ver un anuncio para repetir', redoNext: 'Continuar', redoNote: 'Hasta {m} veces por partida (quedan {n})', redoUsed: '{n} repeticiones' },
  fr: { paused: 'En pause', resume: 'Reprendre', toTitle: 'Titre', share: 'Partager', privacy: 'Politique de confidentialité', adPrivacy: 'Paramètres des annonces',
    redoQ: 'Rejouer ce pot ?', redoWatch: 'Regarder une pub pour rejouer', redoNext: 'Continuer', redoNote: 'Jusqu\'à {m} fois par partie (encore {n})', redoUsed: '{n} rejouées' }
};
for (const l of Object.keys(APP_TEXT)) Object.assign(D[l], APP_TEXT[l]);
// web-only:start
// Web 版だけの「Google Play で手に入れよう」(アプリのファイルには入れない)
const STORE_TEXT = {
  ja: 'Google Play で手に入れよう', en: 'Get it on Google Play', it: 'Disponibile su Google Play', nl: 'Ontdek het op Google Play',
  de: 'Jetzt bei Google Play', es: 'Disponible en Google Play', fr: 'Disponible sur Google Play',
};
for (const l of Object.keys(STORE_TEXT)) D[l].getPlay = STORE_TEXT[l];
// web-only:end

export function detectLang() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && LANGS.includes(q)) return q;
    const s = localStorage.getItem('bonsai-lang');
    if (s && LANGS.includes(s)) return s;
  } catch (e) { /* storage unavailable */ }
  for (const l of (navigator.languages || [navigator.language || 'en'])) {
    const k = String(l).slice(0, 2).toLowerCase();
    if (LANGS.includes(k)) return k;
  }
  return 'en';
}

export let lang = detectLang();

export function setLang(l) {
  if (!LANGS.includes(l)) return;
  lang = l;
  try { localStorage.setItem('bonsai-lang', l); } catch (e) { /* ignore */ }
  document.documentElement.lang = l;
}

// key は "lines.start" のようなドット区切りも可
export function tr(key, vars) {
  let v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), D[lang]);
  if (v == null) v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), D.en);
  if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : ''));
  return v;
}

export function fmtDeg(d) {
  return new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(d);
}
export function fmtInt(n) { return new Intl.NumberFormat(lang).format(n); }

export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach(el => {
    const v = tr(el.dataset.i18n);
    if (typeof v === 'string') el.innerHTML = v; // 自前の固定文言のみ
  });
}
