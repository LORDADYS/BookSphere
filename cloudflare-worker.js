const ALLOWED_ORIGINS = new Set([
  "https://lordadys.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);

const GREETING_CODES = {
  "54a434e246aee7fd0cfa2358e2083c582cff94b39722bbf530dddb5067edbd28": {
    "name": "koks19",
    "greeting": "koks19, пусть новый год станет для тебя чистым листом, на котором появятся десятки историй со счастливым продолжением."
  },
  "5f5f43e8728fa94142403da76072f245edfaa925bae5ffe2abbad59ea39fb472": {
    "name": "Максим Коробов",
    "greeting": "Максим, желаю тебе года, в котором большие цели перестанут казаться далёкими, а маленькие победы будут радовать каждый день."
  },
  "83b655c1775880aaede2b1a2bd6acb8780c1451fb8d1aac7ef954becd490d992": {
    "name": "Илья Узун",
    "greeting": "Илья, пусть в наступающем году любопытство приводит тебя к неожиданным открытиям, а удача помогает вовремя заметить хорошие возможности."
  },
  "ae3417ed13336022864f5f43f3ad2425816a31a50938dc4d1f4dc55995f610b8": {
    "name": "Марк Чернов",
    "greeting": "Марк, желаю тебе смелых замыслов, крепкого вдохновения и такого результата, которым захочется искренне гордиться."
  },
  "8d679e15d921d919d65adc369927e681be4e37922c8ad289ea7ca78109c58c8e": {
    "name": "Кочетков Василий",
    "greeting": "Василий, пусть год будет надёжным, как крепкий фундамент: побольше ясности в планах, верных людей рядом и поводов для спокойной радости."
  },
  "33d1691869d5e72c9bb6696a90fec490409bfd90707ce4bc513f445502b49a09": {
    "name": "старый муму",
    "greeting": "старый муму, желаю, чтобы даже самые обычные дни умели удивлять, смешить и превращаться в воспоминания, к которым приятно возвращаться."
  },
  "f718a03171c0bcd5d75dd6155c59a8d6639e6de3b10a1a630dec80e8b4966023": {
    "name": "Kuroky",
    "greeting": "Kuroky, пусть каждый новый уровень этого года открывает интересные возможности, а сложные задачи оказываются тебе по силам."
  },
  "66483497ded221aefad5ae1fd36cc4b10dfd7f42e656e6a648b788517c54d22b": {
    "name": "Даша Матвеева",
    "greeting": "Даша, желаю тебе побольше дней, когда всё складывается удачно, сообщения радуют, а мечты постепенно становятся реальностью."
  },
  "b51ca62da79a4d914b583612c15b1dbe1c3009b4f0172afc480351d5bca767d4": {
    "name": "Тетяна Воробець",
    "greeting": "Тетяно, нехай новий рік принесе душевний спокій, щирі розмови, натхнення та багато приводів пишатися собою."
  },
  "470220bc2707afe5b8f801481807890c1050e8f600cfb3bb0a87b1c48465a14a": {
    "name": "Мария Котляр",
    "greeting": "Мария, пусть в твоём году будет больше уютных вечеров, красивых впечатлений и встреч, после которых на душе становится светлее."
  },
  "61ec22fb07d655f409058064fb71bf4e18a9d2bb49e720f5146e521b56e09b9f": {
    "name": "Кристалл Клиссен",
    "greeting": "Кристалл, желаю тебе сиять собственным светом, не терять веру в задумки и находить красоту даже в неожиданных поворотах."
  },
  "0cbe94d1ddbcd1e824144398e876d393c1e1a6a27105eec71c7bda6929bb7187": {
    "name": "Лена Лист",
    "greeting": "Лена, пусть этот год перелистывает для тебя только хорошие страницы: с добрыми новостями, интересными людьми и приятными переменами."
  },
  "1542b46a2a2cb64560747498795f1f60a2c9988f6f0f138a3969e9ece7c28bed": {
    "name": "Алина Буква",
    "greeting": "Алина, желаю, чтобы слова находились легко, идеи не иссякали, а всё важное удавалось сказать и сделать вовремя."
  },
  "5f7adb2005ce4eba62357b444284b92c3b0ddaadb3b6f2a889707144a4650aba": {
    "name": "Анна Де Росс",
    "greeting": "Анна, пусть впереди будет год с характером хорошего романа: захватывающее начало, сильные повороты и финалы, которые хочется перечитать."
  },
  "245103a71510359e62f5e5820d1bcbd28ee78c8506891999cb55f67a1a8e76cb": {
    "name": "Набирающий Популярность",
    "greeting": "Набирающий Популярность, желаю, чтобы признание приходило за настоящее дело, аудитория росла, а собственный голос оставался узнаваемым."
  },
  "86da6ee2d397f0836cb6c7a5afabf114cd2874ed74eb84cb26402ea402ca553b": {
    "name": "Филин Железяка",
    "greeting": "Филин Железяка, пусть твоя мудрость не подводит, планы работают без сбоев, а запас прочности хватает на любые приключения."
  },
  "b9ede21707c53f19d5c2ae836e180eea904feee88e9a5dd0b97f7e0ff65afb13": {
    "name": "Корвин Винтермор",
    "greeting": "Корвин, желаю тебе выдержки в метели забот, ясного неба после трудных дней и тепла, которое не зависит от погоды."
  },
  "86d93bf09e6429e2312fc384f92f8499ff14666194565b826aea14b8baad6e09": {
    "name": "LandNessidh",
    "greeting": "LandNessidh, пусть дороги ведут к интересным местам, решения открывают новые горизонты, а рядом встречаются достойные попутчики."
  },
  "00228b8a8ccd9e6a469a6f9a3f667858f49a8d0ba66d98d5537f3b6c80dc07ce": {
    "name": "Виктория Роа",
    "greeting": "Виктория, желаю тебе уверенно выбирать свой путь, чаще слышать добрые слова и получать приятные ответы на важные вопросы."
  },
  "943a211a3e17e93fe9ff3b3ad0c463df0b17549d9f2dc0547b2e987376359bc9": {
    "name": "Shampaniero_j",
    "greeting": "Shampaniero_j, пусть год будет с хорошим послевкусием: яркие события, тёплая компания и ни одного повода жалеть о смелых решениях."
  },
  "54293ce6f1815301291cbb44dafdfb15c85caee7465cac61dbd22a5d1d1a13c1": {
    "name": "Солярис",
    "greeting": "Солярис, желаю тебе находить свою точку равновесия, сохранять внутренний свет и притягивать в жизнь людей с добрыми намерениями."
  },
  "d43488c822b0cddc1f8e8896394e904a4de99586f23cca74cc8670294149a642": {
    "name": "Книжное измерение",
    "greeting": "Книжное измерение, пусть границы привычного расширяются, миры становятся интереснее, а каждая новая глава собирает вокруг себя друзей."
  },
  "c3a6addc7b83ffb43e30d86cd805c0b30b249909151500b5639aeb52218827c2": {
    "name": "Андрей Желябов",
    "greeting": "Андрей, желаю тебе крепкой опоры под ногами, ясных ориентиров и сил доводить до конца всё, что действительно важно."
  },
  "9274c25a8f2076937cec8714c01f9349514268e86b277b21859eedd90199e155": {
    "name": "Ржавый Кот",
    "greeting": "Ржавый Кот, пусть характер остаётся независимым, настроение — бодрым, а в запасе всегда найдётся девять жизней на новые идеи."
  },
  "1e046cc10c435917e4a66a25fcbcb8433d0571b4d1b9490e28d31d8bb007eb12": {
    "name": "Катя Нуар",
    "greeting": "Катя, желаю тебе немного загадки, много вдохновения и такого счастья, которому совершенно не нужно объяснение."
  },
  "87a98a256dbbf962ff7253052587524ab0e645549c228d0393eab8b01e60c071": {
    "name": "Дэйрит",
    "greeting": "Дэйрит, пусть этот год принесёт неожиданные повороты к лучшему, интересные задачи и достаточно времени на то, что нравится именно тебе."
  },
  "a3b98c5123eca2750bc8b0d4e8324bdd452fc2da98b243d806c0b7641b491d2e": {
    "name": "Нора Ан",
    "greeting": "Нора, желаю тебе тихой уверенности, красивых начинаний и людей, рядом с которыми можно быть собой без лишних слов."
  },
  "25ad1f14a4d42d5bccb62ee1e1927c56175e50e814818b1a95c714fa1a2c0b02": {
    "name": "PurpleSlime",
    "greeting": "PurpleSlime, пусть скука растворяется без следа, фантазия работает на полную мощность, а каждый месяц подкидывает что-нибудь классное."
  },
  "77cd5a2630021c4bd87c12850e383bffa2cda0a1cc197b429b675e5a22b1de25": {
    "name": "Эйв",
    "greeting": "Эйв, желаю тебе лёгкости в переменах, смелости в начинаниях и спокойствия там, где раньше было слишком много волнений."
  },
  "7ebe8d72352fc1c275c2742914bce1bebc6741e114bab23eee64deba69ca6066": {
    "name": "Вадим Николаев",
    "greeting": "Вадим, пусть в новом году решения будут удачными, дела — посильными, а свободное время действительно принадлежит тебе."
  },
  "bd38891844fdb9035021e3cdbdfdb7057d432b27e86775a152a0c0434831eaee": {
    "name": "Сметанкин Дмитрий",
    "greeting": "Дмитрий, желаю тебе побольше поводов сказать «вот это получилось!», надёжных союзников и приятных сюрпризов без повода."
  },
  "5d0ac0e6308c62eda13c5c07a44f618fe1f481042d4b40266753898dec22c726": {
    "name": "Дин Констаповски",
    "greeting": "Дин, пусть год не экономит на приключениях, но щедро добавляет здравого смысла, удачных совпадений и хороших финалов."
  },
  "cc608dd987a818eefcce558eb9a644bbec010a8f3a9f5bea4bc5450d90fe2891": {
    "name": "Nick Fried",
    "greeting": "Nick, may the year bring you fresh ideas, loyal people, unexpected opportunities, and plenty of moments worth celebrating."
  },
  "98a36a15ed0924249230bdc73f0fc2521bd477aa4afa87dcd8908d5699421607": {
    "name": "Stigma Abyss",
    "greeting": "Stigma Abyss, пусть даже самые глубокие задумки найдут путь к свету, а сложные главы завершатся сильным и достойным финалом."
  },
  "2d7d68a0e6681b0a9ba8b2279a17358f33852b0ce3fbce2c0985c3f00769799d": {
    "name": "Денис Лытарь",
    "greeting": "Денис, желаю тебе скорости там, где важен рывок, терпения там, где нужен путь, и точного чувства момента."
  },
  "54d7e2b14d83fb92e4891e91af909114a7a8c27fcaabd96fb0f2b7f60c52e51a": {
    "name": "Арис Вега",
    "greeting": "Арис, пусть твоя личная звезда ведёт к новым открытиям, а смелость пробовать новое приносит больше радости, чем тревог."
  },
  "f2c4061a727427cd408b0ca260654bf5183008ffff9bbb4444896d850115c33f": {
    "name": "Люми",
    "greeting": "Люми, желаю тебе быть источником света для собственных мечтаний и чаще оказываться в обстоятельствах, которые согревают."
  },
  "a3f44c57d760392a84d91f148903277df554b168c1696819dc8e7b2628e81105": {
    "name": "Архипов Иван Геннадьевич",
    "greeting": "Иван Геннадьевич, пусть год будет продуктивным и достойным: с крепкими результатами, уважением окружающих и временем для себя."
  },
  "f2949e6acda09ebbfa72f8645b0a177c9cc00ec3afd9f4654ecefaf8c46889d5": {
    "name": "Ricardous",
    "greeting": "Ricardous, желаю тебе редких удачных совпадений, интересных знакомств и решений, которые со временем окажутся особенно верными."
  },
  "fd979da1a359578e110f0ead546ed920b588698684f6a4d32d3d09aef6d04b7f": {
    "name": "Тим Бурн",
    "greeting": "Тим, пусть энергия не заканчивается на полпути, идеи находят применение, а новые возможности приходят вовремя."
  },
  "54c88e1e5a48ed54598b00d0ceb99bd93b511cc7922ae631a028f9f790cd6bb0": {
    "name": "Михаил Отравин",
    "greeting": "Михаил, желаю тебе спокойной силы, крепкого здоровья, ясных мыслей и радости от результатов собственного труда."
  },
  "3e57e83ebbeb96e9a2b6977919b35ebf91056eeafee3e2910da21a8dd86e7f57": {
    "name": "Константин Морозов",
    "greeting": "Константин, пусть даже в самые холодные дни рядом будут тепло, поддержка и занятие, от которого загораются глаза."
  },
  "7717aa7a507e06ced1c2c755147cd02efc176783677c7d2b9ac71d8957ed413f": {
    "name": "Anira Saif",
    "greeting": "Anira, may your year be filled with meaningful discoveries, kind conversations, creative courage, and peaceful moments just for you."
  },
  "5a33ef4cc65121a02ec002e09064666ff5c9f03e93512db521d6943079ebadf5": {
    "name": "Anna Viaro",
    "greeting": "Anna, may every new chapter bring a little wonder, a brave opportunity, and a reason to be proud of how far you've come."
  },
  "ccd1fb9470c42573fabc17a0848df41526e1e1e657ad772d005d0c46f16bfab8": {
    "name": "Cyan",
    "greeting": "Cyan, пусть год раскрасится оттенками, которых ещё не было в палитре: яркими впечатлениями, свежими идеями и добрыми встречами."
  },
  "cc9043a93683091214ca4d7b99df9ab5cd64e0d76b19f38f45f666c3f8b82b35": {
    "name": "Мэри Кин",
    "greeting": "Мэри, желаю тебе вдохновения на большие мечты и терпения на маленькие шаги, из которых складываются настоящие перемены."
  },
  "5dedaf6ad4a9beedc5b0a6bd708d61990bbb5e8173132ebc08db20faf6ea825d": {
    "name": "Некто Спит",
    "greeting": "Некто Спит, пусть будильники будут добрее, отдых — полноценнее, а после пробуждения всегда ждёт что-нибудь приятное."
  },
  "f8912ae391e97743145c8ee8194b9b93063eb20738e19509a26386d7d000135a": {
    "name": "Шиза",
    "greeting": "Шиза, пусть хаос остаётся только источником смешных историй, а в важных делах царят порядок, удача и ясная голова."
  },
  "07a6686ce14ee736be0f1c6013a87ac39db9ae433ee9b5b5bbe607cb750de70e": {
    "name": "Владимир Иванов",
    "greeting": "Владимир, желаю тебе уверенности в выбранном направлении, достойных результатов и побольше хороших новостей от близких."
  },
  "30ce2afc1b8cc1bdd5a5ff5869342c4dfaeb74e9213acbf0d039d57776d8810d": {
    "name": "Олег Скримин",
    "greeting": "Олег, пусть год принесёт крепкие решения, интересные задачи и достаточно поводов выключить дела и просто насладиться моментом."
  },
  "c49b60fea55f64304fb0184ff3315260076e782279948fe3d1abf17ce1655bc0": {
    "name": "Игра Мирами",
    "greeting": "Игра Мирами, желаю, чтобы каждый новый уровень удивлял, правила складывались в твою пользу, а самые интересные квесты приводили к добру."
  },
  "4281b207fc72e6525e39aa186d399348b7f43e28d36a64670000788194c85eff": {
    "name": "Алена Корф",
    "greeting": "Алёна, пусть в твоей истории будет больше свободы, красивых возможностей и людей, которые поддерживают твои самые смелые планы."
  },
  "f04c3099d958100e63a561c49a19fad5d13e6bf5f90828be497e39f74f3868b4": {
    "name": "Gwinn",
    "greeting": "Gwinn, пусть удачные идеи приходят в нужный момент, сложные вопросы находят простые ответы, а хорошее настроение не теряется в суете."
  },
  "251831c2169a4f488a32b1e6418501ed29b1959e930e3cd62e636ebb040cec8f": {
    "name": "Limonad",
    "greeting": "Limonad, желаю тебе года с бодрым вкусом: побольше свежих впечатлений, лёгких побед и приятной неожиданности в каждом сезоне."
  },
  "a1f8b9227918684468e68760c0149273294b99b30985173a7145a0819e783d32": {
    "name": "Al",
    "greeting": "Al, пусть короткие дни не мешают большим планам, а каждый вложенный час возвращается интересным результатом."
  },
  "e08e1f77a12c4680974e1f0f700561893c82465c7d3b5e7f72421bce52b9fa4b": {
    "name": "Кобельник Александр Эдгарович",
    "greeting": "Александр Эдгарович, желаю вам благополучия, надёжности в делах, уважения в общении и радостных событий в кругу близких."
  },
  "d447e969705397d4acb0a2bdd06863b6fa929d14312b2c4506943def2284791f": {
    "name": "Fkyual",
    "greeting": "Fkyual, пусть в новом году найдётся место и для дерзкого эксперимента, и для заслуженного отдыха, и для внезапного везения."
  },
  "183367ef025fe745b1a7b41e9fbee5d75b562be0246284820efbd88fdb5c33fe": {
    "name": "Случайный странник",
    "greeting": "С Новым годом, Случайный странник! Пусть твои маршруты ведут к удивительным открытиям, а Случайный поэт и Случайный путешественник продолжают создавать весёлую путаницу в книжном измерении. Желаю, чтобы даже случайности становились отличными историями!"
  },
  "61ceabf8c031c1b0b4982258c98d66c416490ecf525f27628c06e28af0f034dd": {
    "name": "Княз",
    "greeting": "Княз, желаю тебе благородных целей, твёрдости духа и мудрости отличать важные битвы от тех, в которые не стоит вступать."
  },
  "85a6da82e300f117aa83a53eb2f1f1cef4fb234b2d8e19237f986c6301e4856f": {
    "name": "Сергей Лисовой",
    "greeting": "Сергей, пусть интуиция не подводит, решения оказываются точными, а рядом будут те, с кем можно разделить и успех, и обычный вечер."
  },
  "3bb541a0cb446bd1b191d131bf3e799c91986ba011ca0fe59f0bc1fd279f1b34": {
    "name": "Андрей Мохов",
    "greeting": "Андрей, желаю тебе крепких корней и широких ветвей: устойчивости в главном и свободы расти в любом выбранном направлении."
  },
  "9b4c870f9ac414e92f376fa949a2f47a3463af7f4d76943fc87e92c73114e916": {
    "name": "Ёлка",
    "greeting": "Ёлка, пусть вокруг будет празднично не только зимой: побольше огоньков радости, добрых людей и поводов собираться вместе."
  },
  "30a9ab805533975afb5bd91c818d876427cdb2c28499d7a3426bf9c6b80746fb": {
    "name": "Миноваев Фарид",
    "greeting": "Фарид, желаю тебе года, в котором усилия дают заметный результат, планы обретают форму, а отдых приносит настоящее обновление."
  },
  "9d1e15aeb0864505351ed71ecd759d8b478092d21b3edc44058dd6870baeb85f": {
    "name": "Пророк26",
    "greeting": "Пророк26, пусть предчувствия чаще оказываются приятными, прогнозы сбываются в лучшую сторону, а будущее преподносит хорошие сюрпризы."
  },
  "f86058ddc99a91a7c68266fe50e19e3a267ea94a554f4463b78e913de8081412": {
    "name": "BAN",
    "greeting": "BAN, желаю тебе крепких нервов для сложных задач, лёгкого настроения для повседневности и побед, которыми приятно поделиться."
  },
  "084ccba09759e3ee61bd5da30ff5f18ae17d6825005f4837ddbaca825f83ce3b": {
    "name": "Факел",
    "greeting": "Факел, пусть огонь твоего интереса не гаснет, новые идеи разгораются смело, а рядом всегда найдётся поддержка."
  },
  "48dd0e30ebc30efd162c525c25458134327ec4acc3d07def770ca3c8cde18cfe": {
    "name": "Александр Василевский",
    "greeting": "Александр, желаю тебе точности в решениях, выдержки в непростые моменты и множества поводов почувствовать: всё было не зря."
  },
  "624588653a8e0347deba3317560426b308619cb53f3e96ac9b3d139b7a0a45e9": {
    "name": "Рене Леблан",
    "greeting": "Рене, пусть год будет элегантным в лучших смыслах: меньше лишней суеты, больше красивых решений и приятных совпадений."
  },
  "eaefcdd58aad88910f48b7d8652908d33b00fc7ae3ce07706f155bb270422e22": {
    "name": "Ваня Котик",
    "greeting": "Ваня Котик, желаю тебе мягких пледов, добрых людей, вкусных открытий и такого уюта, который не хочется никуда отпускать."
  },
  "7516923671a400c48ce524862bccb41cb61d9754af1666bd4d5d48e1ec2d0642": {
    "name": "Виликиан",
    "greeting": "Виликиан, пусть масштаб замыслов не пугает, путь к ним становится понятнее, а каждый шаг приносит уверенность."
  },
  "905239b6e1e3188221f94040bf0ab48c001a503fffba35943ab62f3e6f10526e": {
    "name": "Nikki Milano",
    "greeting": "Nikki, may this year surprise you with wonderful people, bold new experiences, creative sparks, and memories that stay bright."
  },
  "a7676925bf8dcf94a52235c6e2809e21025ead13ef7e5974409520e63c56bac0": {
    "name": "РобинБобин",
    "greeting": "РобинБобин, желаю тебе лёгкости на подъём, весёлых историй, верных друзей и приключений, которые заканчиваются благополучно."
  },
  "3b8ae279c19f85a12d0ed853d2fca5b610db3ad2997b28eb0b56a54b869adf45": {
    "name": "Lavi",
    "greeting": "Lavi, пусть год подарит тебе внутреннюю гармонию, смелость выбирать своё и множество маленьких радостей, из которых складывается большое счастье."
  }
};

function corsHeaders(origin) {
  const headers = new Headers({
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept, Content-Type",
    "Access-Control-Max-Age": "86400"
  });
  if (ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(data, status, headers, cache = "no-store") {
  const resultHeaders = new Headers(headers);
  resultHeaders.set("Content-Type", "application/json; charset=utf-8");
  resultHeaders.set("Cache-Control", cache);
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
}

function parseAudiobookCatalog(html, page) {
  const ids = [...new Set([...html.matchAll(/href=["'](?:https?:\/\/author\.today)?\/audiobook\/(\d+)(?:[^"']*)?["']/gi)]
    .map(match => Number(match[1])).filter(id => Number.isSafeInteger(id) && id > 0))];
  const pageNumbers = [...html.matchAll(/[?&]page=(\d+)/gi)]
    .map(match => Number(match[1])).filter(n => Number.isSafeInteger(n) && n > 0);
  const dataPageNumbers = [...html.matchAll(/(?:data-page|data-total-pages|totalPages|lastPage)=["']?(\d+)/gi)]
    .map(match => Number(match[1])).filter(n => Number.isSafeInteger(n) && n > 0);
  return { ids, page, lastPage: Math.max(page, ...pageNumbers, ...dataPageNumbers), count: ids.length };
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, headers);
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed" }, 403, headers);

    const url = new URL(request.url);
    if (url.pathname === "/greeting") {
      const code = (url.searchParams.get("code") || "").replace(/[^a-z0-9]/gi, "").toUpperCase();
      if (code.length !== 12) return json({ error: "Invalid code" }, 400, headers);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
      const hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
      const greeting = GREETING_CODES[hash];
      if (!greeting) return json({ error: "Invalid code" }, 404, headers);
      return json(greeting, 200, headers);
    }

    const catalogMatch = url.pathname.match(/^\/audiobooks\/?$/);
    const workMatch = url.pathname.match(/^\/work\/(\d+)\/details\/?$/);

    if (catalogMatch) {
      const page = Number(url.searchParams.get("page") || 1);
      if (!Number.isSafeInteger(page) || page < 1 || page > 400) {
        return json({ error: "Invalid page; expected 1..400" }, 400, headers);
      }
      try {
        const upstream = await fetch("https://author.today/work/genre/all/audiobook?page=" + page, {
          headers: {
            "Accept": "text/html,application/xhtml+xml",
            "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8",
            "User-Agent": "Mozilla/5.0 (compatible; BookSphere/0.5)"
          },
          redirect: "follow"
        });
        const html = await upstream.text();
        if (!upstream.ok || !html.toLowerCase().includes("author.today")) {
          return json({ error: "Audiobook catalogue request failed", upstreamStatus: upstream.status }, 502, headers);
        }
        const result = parseAudiobookCatalog(html, page);
        if (!result.ids.length) {
          return json({ error: "No audiobook IDs found in catalogue HTML", page, upstreamStatus: upstream.status }, 502, headers);
        }
        return json(result, 200, headers, "public, max-age=300");
      } catch (error) {
        return json({ error: "Could not fetch audiobook catalogue", message: String(error?.message || error) }, 502, headers);
      }
    }

    if (!workMatch) return json({ error: "Not found" }, 404, headers);
    const id = Number(workMatch[1]);
    if (!Number.isSafeInteger(id) || id < 1 || id > 1000000) return json({ error: "Invalid work ID" }, 400, headers);
    try {
      const upstream = await fetch("https://api.author.today/v1/work/" + id + "/details", {
        headers: { "Authorization": "Bearer guest", "Accept": "application/json" },
        redirect: "follow"
      });
      const body = await upstream.text();
      const contentType = upstream.headers.get("Content-Type") || "";
      if (!contentType.toLowerCase().includes("json")) {
        return json({
          error: "Author.Today returned a non-JSON response",
          upstreamStatus: upstream.status,
          upstreamContentType: contentType || "not provided",
          hint: "The API may be returning an edge-protection or maintenance page instead of book data."
        }, 502, headers);
      }
      const responseHeaders = new Headers(headers);
      responseHeaders.set("Content-Type", contentType);
      responseHeaders.set("Cache-Control", "no-store");
      return new Response(body, { status: upstream.status, headers: responseHeaders });
    } catch (error) {
      return json({ error: "Could not reach Author.Today", message: String(error?.message || error) }, 502, headers);
    }
  }
};