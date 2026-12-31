const ALLOWED_ORIGINS = new Set([
  "https://booksphere-main.pages.dev",
  "https://lordadys.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);

const GREETING_CODES = {
  "54a434e246aee7fd0cfa2358e2083c582cff94b39722bbf530dddb5067edbd28": {
    "name": "koks19",
    "greeting": "С Новым годом! Желаю тебе удачи в задуманных делах, интересных событий и поводов гордиться своими результатами."
  },
  "5f5f43e8728fa94142403da76072f245edfaa925bae5ffe2abbad59ea39fb472": {
    "name": "Максим Коробов",
    "greeting": "С Новым годом! Желаю тебе ясных целей, полезных знакомств и возможностей для развития."
  },
  "83b655c1775880aaede2b1a2bd6acb8780c1451fb8d1aac7ef954becd490d992": {
    "name": "Илья Узун",
    "greeting": "С Новым годом! Желаю тебе крепкого здоровья, хорошего настроения и успехов во всех начинаниях."
  },
  "ae3417ed13336022864f5f43f3ad2425816a31a50938dc4d1f4dc55995f610b8": {
    "name": "Марк Чернов",
    "greeting": "С Новым годом! Желаю тебе интересных задач, удачных решений и времени на любимые занятия."
  },
  "8d679e15d921d919d65adc369927e681be4e37922c8ad289ea7ca78109c58c8e": {
    "name": "Кочетков Василий",
    "greeting": "С Новым годом! Желаю тебе чтобы важные дела спорились, а новые идеи находили применение."
  },
  "33d1691869d5e72c9bb6696a90fec490409bfd90707ce4bc513f445502b49a09": {
    "name": "старый муму",
    "greeting": "С Новым годом! Желаю тебе больше поводов посмеяться, интересных открытий и хороших новостей."
  },
  "f718a03171c0bcd5d75dd6155c59a8d6639e6de3b10a1a630dec80e8b4966023": {
    "name": "llywellyn",
    "greeting": "С Новым годом! Желаю тебе успешно завершить задуманные проекты, освоить новое и добиться заметных результатов."
  },
  "66483497ded221aefad5ae1fd36cc4b10dfd7f42e656e6a648b788517c54d22b": {
    "name": "Даша Матвеева",
    "greeting": "С Новым годом! Желаю тебе полезного опыта, приятных событий и новых перспектив."
  },
  "b51ca62da79a4d914b583612c15b1dbe1c3009b4f0172afc480351d5bca767d4": {
    "name": "Тетяна Воробець",
    "greeting": "С Новым годом! Желаю тебе здоровья, интересных событий, успехов в делах и осуществления важных планов"
  },
  "470220bc2707afe5b8f801481807890c1050e8f600cfb3bb0a87b1c48465a14a": {
    "name": "Мария Котляр",
    "greeting": "С Новым годом! Желаю тебе интересных впечатлений, удачных поездок и хороших новостей."
  },
  "61ec22fb07d655f409058064fb71bf4e18a9d2bb49e720f5146e521b56e09b9f": {
    "name": "Кристалл Клиссен",
    "greeting": "С Новым годом! Желаю тебе реализовать задумки, развить способности и найти время для важных дел."
  },
  "0cbe94d1ddbcd1e824144398e876d393c1e1a6a27105eec71c7bda6929bb7187": {
    "name": "Лена Лист",
    "greeting": "С Новым годом! Желаю тебе насыщенных дней, полезных открытий и достойных результатов."
  },
  "1542b46a2a2cb64560747498795f1f60a2c9988f6f0f138a3969e9ece7c28bed": {
    "name": "Алина Буква",
    "greeting": "С Новым годом! Желаю тебе свежих идей, удачных решений и успешно завершённых проектов."
  },
  "5f7adb2005ce4eba62357b444284b92c3b0ddaadb3b6f2a889707144a4650aba": {
    "name": "Анна Де Росс",
    "greeting": "С Новым годом! Желаю тебе увлекательных задач, интересных книг и содержательных разговоров."
  },
  "245103a71510359e62f5e5820d1bcbd28ee78c8506891999cb55f67a1a8e76cb": {
    "name": "Набирающий Популярность",
    "greeting": "С Новым годом! Желаю тебе признания за проделанную работу и новых возможностей для роста."
  },
  "86da6ee2d397f0836cb6c7a5afabf114cd2874ed74eb84cb26402ea402ca553b": {
    "name": "Филин Железяка",
    "greeting": "С Новым годом! Желаю тебе надёжной техники, ясных планов и как можно меньше непредвиденных проблем."
  },
  "b9ede21707c53f19d5c2ae836e180eea904feee88e9a5dd0b97f7e0ff65afb13": {
    "name": "Корвин Винтермор",
    "greeting": "С Новым годом! Желаю тебе больше достижений, меньше суеты и достаточно времени на отдых."
  },
  "86d93bf09e6429e2312fc384f92f8499ff14666194565b826aea14b8baad6e09": {
    "name": "LandNessidh",
    "greeting": "С Новым годом! Желаю тебе новых маршрутов, интересных мест и запоминающихся впечатлений."
  },
  "00228b8a8ccd9e6a469a6f9a3f667858f49a8d0ba66d98d5537f3b6c80dc07ce": {
    "name": "Виктория Роа",
    "greeting": "С Новым годом! Желаю тебе возможностей для развития, поводов для гордости и хороших перемен."
  },
  "943a211a3e17e93fe9ff3b3ad0c463df0b17549d9f2dc0547b2e987376359bc9": {
    "name": "Shampaniero_j",
    "greeting": "С Новым годом! Желаю тебе удачных проектов, интересных встреч и приятных событий."
  },
  "54293ce6f1815301291cbb44dafdfb15c85caee7465cac61dbd22a5d1d1a13c1": {
    "name": "Солярис",
    "greeting": "С Новым годом! Желаю тебе верных решений, полезных совпадений и движения к поставленным целям."
  },
  "d43488c822b0cddc1f8e8896394e904a4de99586f23cca74cc8670294149a642": {
    "name": "Книжное измерение",
    "greeting": "С Новым годом! Желаю тебе новых книг, свежих идей и проектов, которые увлекают с первых шагов."
  },
  "c3a6addc7b83ffb43e30d86cd805c0b30b249909151500b5639aeb52218827c2": {
    "name": "Андрей Желябов",
    "greeting": "С Новым годом! Желаю тебе сил на важные задачи и хороших результатов от проделанной работы."
  },
  "9274c25a8f2076937cec8714c01f9349514268e86b277b21859eedd90199e155": {
    "name": "Ржавый Кот",
    "greeting": "С Новым годом! Желаю тебе независимости суждений, бодрого настроя и новых подходов."
  },
  "1e046cc10c435917e4a66a25fcbcb8433d0571b4d1b9490e28d31d8bb007eb12": {
    "name": "Катя Нуар",
    "greeting": "С Новым годом! Желаю тебе интересных занятий, удачных совпадений и поводов отметить достижения."
  },
  "87a98a256dbbf962ff7253052587524ab0e645549c228d0393eab8b01e60c071": {
    "name": "Дэйрит",
    "greeting": "С Новым годом! Желаю тебе смелости браться за новые задачи и получать удовольствие от результата."
  },
  "a3b98c5123eca2750bc8b0d4e8324bdd452fc2da98b243d806c0b7641b491d2e": {
    "name": "Нора Ан",
    "greeting": "С Новым годом! Желаю тебе реалистичных планов, достижимых целей и хорошей рабочей команды."
  },
  "25ad1f14a4d42d5bccb62ee1e1927c56175e50e814818b1a95c714fa1a2c0b02": {
    "name": "PurpleSlime",
    "greeting": "С Новым годом! Желаю тебе ярких впечатлений, новых увлечений и интересных событий."
  },
  "77cd5a2630021c4bd87c12850e383bffa2cda0a1cc197b429b675e5a22b1de25": {
    "name": "Эйв",
    "greeting": "С Новым годом! Желаю тебе полезных возможностей и удачного старта для новых начинаний."
  },
  "7ebe8d72352fc1c275c2742914bce1bebc6741e114bab23eee64deba69ca6066": {
    "name": "Вадим Николаев",
    "greeting": "С Новым годом! Желаю тебе баланса между работой и отдыхом, удачных решений и стабильности."
  },
  "bd38891844fdb9035021e3cdbdfdb7057d432b27e86775a152a0c0434831eaee": {
    "name": "Сметанкин Дмитрий",
    "greeting": "С Новым годом! Желаю тебе настойчивости, поддержки окружающих и заслуженных успехов."
  },
  "5d0ac0e6308c62eda13c5c07a44f618fe1f481042d4b40266753898dec22c726": {
    "name": "Дин Констаповски",
    "greeting": "С Новым годом! Желаю тебе интереса к сложным задачам и умения вовремя замечать возможности."
  },
  "cc608dd987a818eefcce558eb9a644bbec010a8f3a9f5bea4bc5450d90fe2891": {
    "name": "Nick Fried",
    "greeting": "С Новым годом! Желаю тебе свежих идей, полезных знакомств и интересных проектов."
  },
  "98a36a15ed0924249230bdc73f0fc2521bd477aa4afa87dcd8908d5699421607": {
    "name": "Stigma Abyss",
    "greeting": "С Новым годом! Желаю тебе понятных задач, последовательной работы и хороших итогов."
  },
  "2d7d68a0e6681b0a9ba8b2279a17358f33852b0ce3fbce2c0985c3f00769799d": {
    "name": "Денис Лытарь",
    "greeting": "С Новым годом! Желаю тебе возможностей, которые появятся вовремя, и заметных результатов."
  },
  "54d7e2b14d83fb92e4891e91af909114a7a8c27fcaabd96fb0f2b7f60c52e51a": {
    "name": "Арис Вега",
    "greeting": "С Новым годом! Желаю тебе новых навыков, удачных экспериментов и времени на отдых."
  },
  "f2c4061a727427cd408b0ca260654bf5183008ffff9bbb4444896d850115c33f": {
    "name": "Люми",
    "greeting": "С Новым годом! Желаю тебе неиссякаемого вдохновения, интересных идей и побольше поводов для радостной суеты! Пусть твоя привычка оживлять платформу и поднимать вокруг неё движ никогда не исчезает, а все затеи заканчиваются удачно!"
  },
  "a3f44c57d760392a84d91f148903277df554b168c1696819dc8e7b2628e81105": {
    "name": "Архипов Иван Геннадьевич",
    "greeting": "С Новым годом! Желаю тебе уверенности в решениях, интересных задач и времени на личные планы."
  },
  "f2949e6acda09ebbfa72f8645b0a177c9cc00ec3afd9f4654ecefaf8c46889d5": {
    "name": "Ricardous",
    "greeting": "С Новым годом! Желаю тебе удачных проектов, содержательных разговоров и хорошего настроения."
  },
  "fd979da1a359578e110f0ead546ed920b588698684f6a4d32d3d09aef6d04b7f": {
    "name": "Тим Бурн",
    "greeting": "С Новым годом! Желаю тебе энергии для важных дел и терпения для долгосрочных планов."
  },
  "54c88e1e5a48ed54598b00d0ceb99bd93b511cc7922ae631a028f9f790cd6bb0": {
    "name": "Михаил Отравин",
    "greeting": "С Новым годом! Желаю тебе чтобы твои гифки и картинки генерировались без капризов — хотя бы иногда с первого раза, а результат наконец удивлял не только зрителей, но и самого автора."
  },
  "3e57e83ebbeb96e9a2b6977919b35ebf91056eeafee3e2910da21a8dd86e7f57": {
    "name": "Константин Морозов",
    "greeting": "С Новым годом! Желаю тебе выдержки в сложных ситуациях и точных решений."
  },
  "7717aa7a507e06ced1c2c755147cd02efc176783677c7d2b9ac71d8957ed413f": {
    "name": "Anira Saif",
    "greeting": "С Новым годом! Желаю тебе интересных задач, реальных возможностей и приятного досуга."
  },
  "5a33ef4cc65121a02ec002e09064666ff5c9f03e93512db521d6943079ebadf5": {
    "name": "Anna Viaro",
    "greeting": "С Новым годом! Желаю тебе новых знаний, творческой смелости и удачных начинаний."
  },
  "ccd1fb9470c42573fabc17a0848df41526e1e1e657ad772d005d0c46f16bfab8": {
    "name": "Cyan",
    "greeting": "С Новым годом! Желаю тебе свежих впечатлений, новых идей и хороших поводов попробовать новое."
  },
  "cc9043a93683091214ca4d7b99df9ab5cd64e0d76b19f38f45f666c3f8b82b35": {
    "name": "Мэри Кин",
    "greeting": "С Новым годом! Желаю тебе вдохновения для проектов и дисциплины для их завершения."
  },
  "5dedaf6ad4a9beedc5b0a6bd708d61990bbb5e8173132ebc08db20faf6ea825d": {
    "name": "Некто Спит",
    "greeting": "С Новым годом! Желаю тебе полноценного отдыха и новых интересных целей."
  },
  "f8912ae391e97743145c8ee8194b9b93063eb20738e19509a26386d7d000135a": {
    "name": "Шиза",
    "greeting": "С Новым годом! Желаю тебе порядка в делах, ясности в планах и приятных неожиданностей."
  },
  "07a6686ce14ee736be0f1c6013a87ac39db9ae433ee9b5b5bbe607cb750de70e": {
    "name": "Владимир Иванов",
    "greeting": "С Новым годом! Желаю тебе чтобы Мирограф развивался, выдавал всё более интересные результаты и радовал новыми возможностями."
  },
  "30ce2afc1b8cc1bdd5a5ff5869342c4dfaeb74e9213acbf0d039d57776d8810d": {
    "name": "Олег Скримин",
    "greeting": "С Новым годом! Желаю тебе меньше суеты, больше полезных дел и хороших новостей."
  },
  "c49b60fea55f64304fb0184ff3315260076e782279948fe3d1abf17ce1655bc0": {
    "name": "Игра Мирами",
    "greeting": "С Новым годом! Желаю вам интересных проектов, новых идей, слаженной работы и полезного опыта!"
  },
  "4281b207fc72e6525e39aa186d399348b7f43e28d36a64670000788194c85eff": {
    "name": "Алена Корф",
    "greeting": "С Новым годом! Желаю тебе серьёзных достижений и весёлых событий."
  },
  "f04c3099d958100e63a561c49a19fad5d13e6bf5f90828be497e39f74f3868b4": {
    "name": "Gwinn",
    "greeting": "С Новым годом! Желаю тебе ответов на сложные вопросы и воплощения намеченных планов."
  },
  "251831c2169a4f488a32b1e6418501ed29b1959e930e3cd62e636ebb040cec8f": {
    "name": "Limonad",
    "greeting": "С Новым годом! Желаю тебе свежего взгляда на привычные вещи и удачи в начинаниях."
  },
  "a1f8b9227918684468e68760c0149273294b99b30985173a7145a0819e783d32": {
    "name": "Al",
    "greeting": "С Новым годом! Желаю тебе времени на важное, сил на сложное и хороших результатов."
  },
  "e08e1f77a12c4680974e1f0f700561893c82465c7d3b5e7f72421bce52b9fa4b": {
    "name": "Кобельник Александр Эдгарович",
    "greeting": "С Новым годом! Желаю тебе продуктивной работы и смелости пробовать новые подходы."
  },
  "d447e969705397d4acb0a2bdd06863b6fa929d14312b2c4506943def2284791f": {
    "name": "Fkyual",
    "greeting": "С Новым годом! Желаю тебе возможностей для реализации задумок и последовательного движения к целям."
  },
  "183367ef025fe745b1a7b41e9fbee5d75b562be0246284820efbd88fdb5c33fe": {
    "name": "Случайный странник",
    "greeting": "С Новым годом! Желаю тебе хорошего настроения, удачных задумок и чтобы твои Случайные клоны — Случайный поэт и Случайный путешественник — и дальше добавляли весёлой путаницы в книжное измерение!"
  },
  "61ceabf8c031c1b0b4982258c98d66c416490ecf525f27628c06e28af0f034dd": {
    "name": "Княз",
    "greeting": "С Новым годом! Желаю тебе наконец взяться за свою РеалRPG, которую ты всё собираешься начать писать, найти для неё самые удачные сюжетные решения и однажды порадовать читателей готовой историей! Пусть вдохновение не подводит, а задумки наконец превращаются в первые главы!"
  },
  "85a6da82e300f117aa83a53eb2f1f1cef4fb234b2d8e19237f986c6301e4856f": {
    "name": "Сергей Лисовой",
    "greeting": "С Новым годом! Желаю тебе удачных дней, интересных задач и поводов гордиться проделанной работой."
  },
  "3bb541a0cb446bd1b191d131bf3e799c91986ba011ca0fe59f0bc1fd279f1b34": {
    "name": "Андрей Мохов",
    "greeting": "С Новым годом! Желаю тебе воплощения идей и результатов, которыми можно быть довольным."
  },
  "9b4c870f9ac414e92f376fa949a2f47a3463af7f4d76943fc87e92c73114e916": {
    "name": "Ёлка",
    "greeting": "С Новым годом! Желаю тебе ясности в сложных вопросах и успеха в важных делах."
  },
  "30a9ab805533975afb5bd91c818d876427cdb2c28499d7a3426bf9c6b80746fb": {
    "name": "Миноваев Фарид",
    "greeting": "С Новым годом! Желаю тебе новых впечатлений, полезных навыков и возможностей для роста."
  },
  "9d1e15aeb0864505351ed71ecd759d8b478092d21b3edc44058dd6870baeb85f": {
    "name": "Пророк26",
    "greeting": "С Новым годом! Желаю тебе чувства юмора, находчивости и удачи в непростых ситуациях."
  },
  "f86058ddc99a91a7c68266fe50e19e3a267ea94a554f4463b78e913de8081412": {
    "name": "BAN",
    "greeting": "С Новым годом! Желаю тебе завершённых проектов, освоенных навыков и достигнутых целей."
  },
  "084ccba09759e3ee61bd5da30ff5f18ae17d6825005f4837ddbaca825f83ce3b": {
    "name": "Факел",
    "greeting": "С Новым годом! Желаю тебе меньше препятствий, больше удачных решений и времени на себя."
  },
  "48dd0e30ebc30efd162c525c25458134327ec4acc3d07def770ca3c8cde18cfe": {
    "name": "Александр Василевский",
    "greeting": "С Новым годом! Желаю тебе полезного опыта, хороших событий и новых перспектив каждый месяц."
  },
  "624588653a8e0347deba3317560426b308619cb53f3e96ac9b3d139b7a0a45e9": {
    "name": "Рене Леблан",
    "greeting": "С Новым годом! Желаю тебе здоровья, благополучия, стабильности и успехов во всех делах."
  },
  "eaefcdd58aad88910f48b7d8652908d33b00fc7ae3ce07706f155bb270422e22": {
    "name": "Ваня Котик",
    "greeting": "С Новым годом! Желаю тебе хороших новостей, интересных возможностей и заслуженных результатов."
  },
  "7516923671a400c48ce524862bccb41cb61d9754af1666bd4d5d48e1ec2d0642": {
    "name": "Виликиан",
    "greeting": "С Новым годом! Желаю тебе отличного старта, последовательного движения и небольших побед."
  },
  "905239b6e1e3188221f94040bf0ab48c001a503fffba35943ab62f3e6f10526e": {
    "name": "Nikki Milano",
    "greeting": "С Новым годом! Желаю тебе необычных идей, интересных творческих находок и проектов, которыми захочется поделиться."
  },
  "a7676925bf8dcf94a52235c6e2809e21025ead13ef7e5974409520e63c56bac0": {
    "name": "РобинБобин",
    "greeting": "С Новым годом! Желаю тебе интересных открытий, практических навыков и уверенности в своих силах."
  },
  "3b8ae279c19f85a12d0ed853d2fca5b610db3ad2997b28eb0b56a54b869adf45": {
    "name": "Lavi",
    "greeting": "С Новым годом! Желаю тебе спокойного решения текущих вопросов и новых поводов для оптимизма."
  },
  "a31fd9d47d2c8d67a40526761aeaa66457e32964f41f73f042c7e77fdad1337e": {
    "name": "Кристина Вайс",
    "greeting": "С Новым годом! Желаю тебе вдохновения, ярких впечатлений и новых возможностей для воплощения самых интересных задумок."
  },
  "549e95699b312b01573988a632f9e111672667995639ddcdd9f705f314547417": {
    "name": "Ксения Родионова",
    "greeting": "С Новым годом! Желаю тебе радостных событий, удачных начинаний и побольше приятных открытий на каждом шагу."
  },
  "53be5294feed73ae588b4571ef68c98754765a17db7b72303ae6bea7cbbdab2c": {
    "name": "Vitya Pupkin",
    "greeting": "С Новым годом, Витя! Желаю тебе вдохновения для BookSphere, удачных идей, интересных книг и чтобы каждый задуманный проект постепенно становился реальностью. Пусть впереди будет много хороших открытий и поводов гордиться своей работой."
  },
  "30d49ffbbaf4d6e9bb124d6d17d5731169b70e294a5f8eab93e6a7e2d46d0d21": {
    "name": "Палка-Копалка",
    "greeting": "Пусть Новый год станет началом чего-то удивительного! Желаю побольше счастливых моментов, интересных открытий и историй, которые захочется перечитывать снова и снова. Пусть мечты постепенно становятся реальностью, рядом будут хорошие люди, а каждый день приносит повод улыбнуться."
  },
  "47c2d3c92f642df8c3bfba5f75d91174db0b988d96b341d06b1a2e6495d89c18": {
    "name": "Олександр Богданов",
    "greeting": "С Новым годом! Желаю тебе смелых идей, интересных творческих экспериментов и проектов, которые найдут отклик у читателей."
  },
  "449fb4884d9f5ceedf3db8552059358b9546fe3cf4ec359e46c41f4d02e8181c": {
    "name": "Dr.Sigma",
    "greeting": "С Новым годом! Желаю тебе нестандартных мыслей, вдохновения для новых работ и читателей, готовых оценить самые необычные идеи."
  },
  "7e932af4b70d86bfd0e91dd0ad1c01a69b1e051b4176b26e97852e05908a81c4": {
    "name": "Кай Северов",
    "greeting": "С Новым годом! Желаю тебе успешных книг, благодарных читателей, точных решений и новых полезных открытий в писательском деле."
  },
  "18f7458b9850a5847898cde5680a3df4ead00b8bc0b168afcaaf2e49b0f700ec": {
    "name": "Петлявин",
    "greeting": "С Новым годом! Желаю неиссякаемого чувства юмора, новых сюжетных находок и ярких персонажей. Пусть инопланетные технологии никогда не подводят, межгалактические путешествия проходят успешно, а земные читатели с удовольствием следят за твоими историями!"
  }
  "6efa62ee549f659692b95081ccbfa3cf3e97b972c85b010bfd7242caaf93591b": {
    "name": "Агни Канова",
    "greeting": "С Новым годом, Агни! Желаю вдохновения, смелых идей и историй, которые находят дорогу к сердцам читателей. Пусть впереди будет больше радостных открытий, тёплых встреч и поводов гордиться тем, что создаёшь!"
  }
};

const GREETING_PROFILE_SLUGS = {"vitya pupkin":"vitya_pupkin","koks19":"koks19","максим коробов":"brianrocsoe","илья узун":"id29865244","марк чернов":"mark_iv","кочетков василий":"koochur61vlad","старый муму":"dimalogvinenko","llywellyn":"llywellyn","даша матвеева":"da6a_mat","тетяна воробець":"vorobectetana47","мария котляр":"id3658744","кристалл клиссен":"klissen","лена лист":"lenalist","алина буква":"chuzzlya","анна де росс":"annadeross_ra","набирающий популярность":"subscribe","филин железяка":"eon7777","корвин винтермор":"wintermor","landnessidh":"landnessidh","виктория роа":"vroa","shampaniero_j":"shampanierick","солярис":"solyris","книжное измерение":"liyamfantasy1980","андрей желябов":"vdcore","ржавый кот":"rzhavyikot","катя нуар":"katyanuar","дэйрит":"vinogradovaz","нора ан":"nora_an","purpleslime":"purpleslime","эйв":"yumashevamadina","вадим николаев":"v_nikolaev","сметанкин дмитрий":"rdiclic","дин констаповски":"konstapowski","nick fried":"korneeva_ksyu","stigma abyss":"stigma_abyss","денис лытарь":"royalhell","арис вега":"stepanisenkoekaterina","люми":"neurolumi","архипов иван геннадьевич":"superkot12071982","ricardous":"richard60","тим бурн":"timburn","михаил отравин":"hastwar","константин морозов":"konstantinmorozov3","anira saif":"u139anira","anna viaro":"viaro","cyan":"lucky_cyan","мэри кин":"weatherman700","некто спит":"sarvaroff92","шиза":"dmitrijbaranov200","владимир иванов":"woodelf","олег скримин":"olegskrimin","игра мирами":"linaglazneva","алена корф":"alena_korf","gwinn":"gwinnark","limonad":"limonad","al":"bav9905890","кобельник александр эдгарович":"istinazakonymirozdaniya","fkyual":"slojnoigorvolobuev","случайный странник":"master_opal","княз":"knyazik","сергей лисовой":"dns_logo","андрей мохов":"andymokhov","ёлка":"kochurova_vi","миноваев фарид":"pav45","пророк26":"p2626","ban":"anatoliybn1","факел":"fakel21","александр василевский":"vasilevszarevo","рене леблан":"ele563","ваня котик":"strophe23","виликиан":"yann2011","nikki milano":"nikki_milano","робинбобин":"robinbobin797","lavi":"kurokidean","кристина вайс":"waiss","ксения родионова":"thedeadone1188","палка-копалка":"palka_kopalka27","олександр богданов":"bogdanov_xander","dr.sigma":"qpdb69mw","кай серов":"kayseverov","петлявин":"celevgen009","агни канова":"nica_68_90"};
const SESSION_COOKIE = "bs_session";
function getCookie(request,name){const c=request.headers.get("Cookie")||"";for(const p of c.split(";")){const i=p.indexOf("=");if(i>=0&&p.slice(0,i).trim()===name)return p.slice(i+1).trim();}return "";}
function normalizeProfileSlug(value){let s=String(value||"").trim();if(!s)return "";if(s.startsWith("https://")||s.startsWith("http://")){try{s=new URL(s).pathname;}catch{return "";}}s=s.split("?")[0].split("#")[0];while(s.startsWith("/"))s=s.slice(1);while(s.endsWith("/"))s=s.slice(0,-1);const a=s.split("/").filter(Boolean);if(a.length)s=a[a.length-1];if(s.startsWith("@"))s=s.slice(1);return s.toLowerCase();}
async function getGreetingSession(request,env){const token=getCookie(request,SESSION_COOKIE);if(!token||token.length<30||token.length>100)return null;const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));const h=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");return await env.ACCOUNTS_DB.prepare("SELECT s.user_id,u.login,u.author_today_nickname,u.author_today_user_id,u.author_today_user_id_normalized,u.role,u.status FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? LIMIT 1").bind(h,new Date().toISOString()).first();}
async function handleAdminUserUpdate(request,env,headers){
  const session=await getGreetingSession(request,env);
  if(!session||session.status!=="active")return json({error:"Authentication required"},401,headers);
  if(Number(session.user_id)!==1||session.role!=="admin"||String(session.login||"").trim().toLowerCase()!=="vitya-pupkin")return json({error:"Owner access required"},403,headers);
  let data;try{data=await request.json();}catch{return json({error:"Expected JSON body"},400,headers);}
  const id=Number(data?.id);
  if(!Number.isSafeInteger(id)||id<=1)return json({error:"The owner account cannot be changed"},400,headers);
  const role=data.role,status=data.status;
  if(role!==undefined&&!["user","admin"].includes(role))return json({error:"Invalid role"},400,headers);
  if(status!==undefined&&!["active","blocked"].includes(status))return json({error:"Invalid status"},400,headers);
  if(role===undefined&&status===undefined)return json({error:"No changes supplied"},400,headers);
  const existing=await env.ACCOUNTS_DB.prepare("SELECT id,role,status FROM users WHERE id=?").bind(id).first();
  if(!existing)return json({error:"Account not found"},404,headers);
  if(role==="admin"&&existing.role!=="admin")return json({error:"New administrator accounts are not permitted"},403,headers);
  const nextRole=role??existing.role,nextStatus=status??existing.status;
  const statements=[env.ACCOUNTS_DB.prepare("UPDATE users SET role=?,status=?,updated_at=? WHERE id=?").bind(nextRole,nextStatus,new Date().toISOString(),id)];
  if(nextStatus==="blocked")statements.push(env.ACCOUNTS_DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(id));
  await env.ACCOUNTS_DB.batch(statements);
  return json({ok:true,user:{id,role:nextRole,status:nextStatus}},200,headers);
}

function corsHeaders(origin) {
  const headers = new Headers({
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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

const ADMIN_PANEL="<!doctype html><html lang=\"ru\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>BookSphere Admin</title><style>body{margin:0;background:#0b1220;color:#eee;font:14px system-ui;padding:24px}h1{color:#d8b77e}button,input{padding:10px;margin:4px;background:#172338;color:#eee;border:1px solid #445}table{width:100%;border-collapse:collapse;margin-top:15px}td,th{text-align:left;padding:9px;border-bottom:1px solid #334}th{color:#d8b77e}pre{white-space:pre-wrap;max-width:420px}small{color:#9baac0}</style><h1>BookSphere · Администрирование</h1><button id=\"u\">Пользователи</button><button id=\"g\">Подарки</button><input id=\"q\" placeholder=\"Поиск\"><span id=\"info\"></span><table><thead id=\"h\"></thead><tbody id=\"b\"></tbody></table><script>\nconst $=x=>document.getElementById(x);let tab=\"users\",all=[];\nasync function load(){const r=await fetch(\"?admin=\"+tab+\"&q=\"+encodeURIComponent($(\"q\").value),{credentials:\"same-origin\",cache:\"no-store\"});const d=await r.json();if(!r.ok){$(\"info\").textContent=d.error;return}all=d.items;$(\"info\").textContent=\"Всего: \"+d.total+(\"redeemed\" in d?\" · Получено: \"+d.redeemed:\"\");render()}\nfunction cell(tr,v){const td=document.createElement(\"td\");td.textContent=v==null?\"—\":String(v);tr.appendChild(td)}\nfunction render(){const gifts=tab===\"gifts\";$(\"h\").innerHTML=gifts?\"<tr><th>Получатель</th><th>Профиль</th><th>Код</th><th>Статус</th><th>Кто получил</th><th>Дата</th><th>Поздравление</th></tr>\":\"<tr><th>ID</th><th>Логин</th><th>Author.Today</th><th>Профиль</th><th>Роль</th><th>Статус</th><th>Создан</th></tr>\";$(\"b\").replaceChildren();all.filter(x=>Object.values(x).join(\" \").toLowerCase().includes($(\"q\").value.toLowerCase())).forEach(x=>{const tr=document.createElement(\"tr\");if(gifts){cell(tr,x.recipient);cell(tr,x.profile_slug);cell(tr,x.code||\"Код не сохранён\");cell(tr,x.status===\"redeemed\"?\"Получен\":\"Выдан\");cell(tr,x.redeemed_by);cell(tr,x.redeemed_at);cell(tr,x.greeting)}else{cell(tr,x.id);cell(tr,x.login);cell(tr,x.author_today_nickname);cell(tr,x.author_today_user_id);cell(tr,x.role);cell(tr,x.status);cell(tr,x.created_at)}$(\"b\").appendChild(tr)})}\n$(\"u\").onclick=()=>{tab=\"users\";load()};$(\"g\").onclick=()=>{tab=\"gifts\";load()};$(\"q\").oninput=()=>render();load();\n</script></html>";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }
        if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed" }, 403, headers);

    const url = new URL(request.url);
    if (url.pathname === "/api/admin/users/update") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, headers);
      return handleAdminUserUpdate(request, env, headers);
    }
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, headers);

    if (url.pathname === "/greeting" && url.searchParams.has("admin")) {
      const adminSession=await getGreetingSession(request,env);
      if(!adminSession||adminSession.status!=="active") return json({error:"Authentication required"},401,headers);
      if(Number(adminSession.user_id)!==1||adminSession.role!=="admin"||String(adminSession.login||"").trim().toLowerCase()!=="vitya-pupkin") return json({error:"Owner access required"},403,headers);
      const action=url.searchParams.get("admin");
      if(action==="panel") return new Response(ADMIN_PANEL,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"}});
      if(action==="users"){
        const page=Math.max(1,Number(url.searchParams.get("page")||1)),limit=50,offset=(page-1)*limit,q=(url.searchParams.get("q")||"").slice(0,100),like="%"+q+"%";
        const userId=Number(url.searchParams.get("userId")||0);
        if(Number.isSafeInteger(userId)&&userId>0){
          const user=await env.ACCOUNTS_DB.prepare("SELECT id,login,author_today_nickname,author_today_user_id,role,status,created_at,updated_at FROM users WHERE id=?").bind(userId).first();
          return user?json({user},200,headers):json({error:"Account not found"},404,headers);
        }
        const role=url.searchParams.get("role")==="admin"?"admin":url.searchParams.get("role")==="user"?"user":"";
        const status=url.searchParams.get("status")==="active"?"active":url.searchParams.get("status")==="blocked"?"blocked":"";
        const where="WHERE (?='' OR login LIKE ? OR author_today_nickname LIKE ? OR author_today_user_id LIKE ?) AND (?='' OR role=?) AND (?='' OR status=?)";
        const args=[q,like,like,like,role,role,status,status];
        const count=await env.ACCOUNTS_DB.prepare("SELECT COUNT(*) AS total FROM users "+where).bind(...args).first();
        const rows=await env.ACCOUNTS_DB.prepare("SELECT id,login,author_today_nickname,author_today_user_id,role,status,created_at,updated_at FROM users "+where+" ORDER BY id DESC LIMIT ? OFFSET ?").bind(...args,limit,offset).all();
        return json({items:rows.results||[],total:Number(count?.total||0),page,limit},200,headers);
      }
      if(action==="gifts"){
        const rows=await env.ACCOUNTS_DB.prepare("SELECT r.code_hash,r.redeemed_at,u.login AS redeemed_by,u.author_today_nickname AS redeemed_nickname,u.author_today_user_id AS redeemed_profile FROM greeting_redemptions r LEFT JOIN users u ON u.id=r.user_id").all();
        const redemptions=new Map((rows.results||[]).map(r=>[r.code_hash,r]));
        const opened=await env.ACCOUNTS_DB.prepare("SELECT e.id AS event_id,e.code_hash,e.opened_at,COALESCE(e.opened_by_login,u.login) AS opened_by FROM gift_open_events e LEFT JOIN users u ON u.id=e.opened_by_user_id ORDER BY e.opened_at DESC,e.id DESC").all();
        const events=new Map();
        for(const event of opened.results||[]){if(!events.has(event.code_hash))events.set(event.code_hash,[]);events.get(event.code_hash).push(event);}
        const items=[];
        for(const [hash,g] of Object.entries(GREETING_CODES)){
          const r=redemptions.get(hash),name=String(g.name||""),history=events.get(hash)||[];
          const base={recipient:name,profile_slug:GREETING_PROFILE_SLUGS[name.trim().toLowerCase()]||"",code:null,greeting:g.greeting||"",status:r?"redeemed":"issued",redeemed_by:r?.redeemed_by||null,redeemed_nickname:r?.redeemed_nickname||null,redeemed_profile:r?.redeemed_profile||null,redeemed_at:r?.redeemed_at||null};
          if(!history.length)items.push({...base,event_id:null,opened_at:null,opened_by:null});
          else for(const event of history)items.push({...base,event_id:event.event_id,opened_at:event.opened_at,opened_by:event.opened_by||null});
        }
        const q=(url.searchParams.get("q")||"").trim().toLowerCase();
        const openedFilter=url.searchParams.get("opened")||"";
        const searched=q?items.filter(item=>Object.values(item).some(value=>String(value??"").toLowerCase().includes(q))):items;
        const filtered=openedFilter==="opened"?searched.filter(item=>item.event_id!==null):openedFilter==="not_opened"?searched.filter(item=>item.event_id===null):searched;
        const page=Math.max(1,Number(url.searchParams.get("page")||1)),limit=50,offset=(page-1)*limit;
        return json({items:filtered.slice(offset,offset+limit),total:filtered.length,redeemed:items.filter(x=>x.status==="redeemed").length,limit,codeStorage:"Gift codes are hash-only; every opening is logged separately."},200,headers);
      }
      return json({error:"Unknown admin action"},404,headers);
    }
    if (url.pathname === "/greeting") {
      const session=await getGreetingSession(request,env);
      if(!session||session.status!=="active") return json({error:"Authentication required"},401,headers);
      const code=(url.searchParams.get("code")||"").replace(/[^a-z0-9]/gi,"").toUpperCase();
      if(!code) return json({redeemed:false},200,headers);
      if(code.length!==12) return json({error:"Invalid code"},400,headers);
      const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code));
      const hash=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");
      const greeting=GREETING_CODES[hash];
      if(!greeting) return json({error:"Invalid code"},404,headers);
      const saved=await env.ACCOUNTS_DB.prepare("SELECT code_hash FROM greeting_redemptions WHERE user_id=? LIMIT 1").bind(session.user_id).first();
      if(saved){
        if(saved.code_hash!==hash) return json({error:"A different gift has already been redeemed for this account"},409,headers);
        await env.ACCOUNTS_DB.prepare("INSERT INTO gift_open_events (code_hash,opened_by_user_id,opened_by_login) VALUES (?,?,?)").bind(hash,session.user_id,session.login||"").run();
        return json(greeting,200,headers);
      }
      const expected=GREETING_PROFILE_SLUGS[String(greeting.name||"").trim().toLowerCase()];
      const actual=normalizeProfileSlug(session.author_today_user_id||session.author_today_user_id_normalized);
      const nickname=String(session.author_today_nickname||"").trim().toLowerCase();
      if(!expected||actual!==expected||nickname!==String(greeting.name||"").trim().toLowerCase()) return json({error:"Profile details do not match this gift"},403,headers);
      try{await env.ACCOUNTS_DB.prepare("INSERT INTO greeting_redemptions (user_id,code_hash,recipient_slug,redeemed_at) VALUES (?,?,?,?)").bind(session.user_id,hash,expected,new Date().toISOString()).run();}
      catch(error){const existing=await env.ACCOUNTS_DB.prepare("SELECT code_hash FROM greeting_redemptions WHERE user_id=? LIMIT 1").bind(session.user_id).first();if(existing&&GREETING_CODES[existing.code_hash]){await env.ACCOUNTS_DB.prepare("INSERT INTO gift_open_events (code_hash,opened_by_user_id,opened_by_login) VALUES (?,?,?)").bind(existing.code_hash,session.user_id,session.login||"").run();return json(GREETING_CODES[existing.code_hash],200,headers);}return json({error:"This gift has already been redeemed"},409,headers);}
      await env.ACCOUNTS_DB.prepare("INSERT INTO gift_open_events (code_hash,opened_by_user_id,opened_by_login) VALUES (?,?,?)").bind(hash,session.user_id,session.login||"").run();
      return json(greeting,200,headers);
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