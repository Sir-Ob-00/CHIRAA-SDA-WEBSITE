// Public-page copy uses the existing WCM schema: every heading, card and image is editable.
const card = (title, description, image = '', linkLabel = '', linkUrl = '') => ({ title, description, image, imageAlt: title, linkLabel, linkUrl })
const page = (title, intro, image, sections) => ({ title, intro, image, imageAlt: title, sections })
const ministry = (title, intro, image, activities) => page(title, intro, image, [
  card('Our mission', intro, '', 'Find your place', '/contact'),
  ...activities.map(([heading, text]) => card(heading, text)),
  card('Take the next step', 'You do not need to know everyone or have everything figured out to take part. Contact the church to learn about the next gathering, volunteering opportunities and how to get involved.', '', 'Get in touch', '/contact'),
])
export const publicPageDefaults = {
  about: page('Rooted in faith. Growing together.', 'We are a Seventh-day Adventist community in Chiraa, Ghana, following Jesus and sharing His love through worship, friendship and service.', '/images/1.jpg', [
    card("Our Mission", "The mission of the Seventh-day Adventist Church is to make disciples of Jesus Christ who live as His loving witnesses and proclaim the everlasting gospel of the Three Angels? Messages (Revelation 14:6?12) in preparation for His soon return. Its vision is the restoration of all creation to full harmony with God?s will and righteousness.", "/images/district_games.jpg", "Get to know more", "https://gc.adventist.org/official-statements/mission-statement-of-the-seventh-day-adventist-church/"),
    card("Our Beliefs", "Upholding the Protestant conviction of Sola Scriptura (?Bible only?), these 28 Fundamental Beliefs describe how Seventh-day Adventists interpret Scripture for daily application.", "/images/anniversary_2.jpg", "Read more", "https://adventist.org/beliefs"),
    card("Our History", "Before becoming Seventh-day Adventists, the founders of the denomination were sitting in the pews of other protestant churches in the early-to-mid 1800s. They were farmers, lawyers, teachers?and a handful of Adventism?s prominent early leaders were already involved in pastoral ministry.", "/images/anniversary_3.jpg", "Read More", "https://adventist.org/identity/history"),
    card("Our Identity", "Did you recently meet an Adventist? Maybe you saw an ad for an event at a local Adventist church, or drove by one of the denomination?s schools or hospitals. You may have just heard the word ?Adventist? somewhere and want to find more about what it means.", "/images/women_ministries.jpg", "Read more", "https://adventist.org/identity"),
  ]),
  departments: page('A place to belong. A way to serve.', 'Discover the ministries that help our church family grow in faith, care for one another and serve the community.', '/images/district_games.jpg', [
    card('Youth Ministries', 'Friendship, Bible discovery, service and leadership for young people. Explore opportunities to grow in faith and put it into action.', '/images/play_grounds.jpg', 'Explore Youth Ministries', '/departments/youth'),
    card("Women's Ministry", 'A welcoming community of women encouraging one another through prayer, Bible study, fellowship and practical care.', '/images/women_ministries.jpg', "Explore Women's Ministry", '/departments/women'),
    card("Men's Ministry", 'Growing as men of faith through honest friendship, responsibility, service and care for our families and neighbours.', '/images/district_games.jpg', "Explore Men's Ministry", '/departments/men'),
    card("Children's Ministry", 'Helping children discover the love of Jesus through Bible stories, songs, creative learning and a caring church community.', '/images/anniversary_2.jpg', "Explore Children's Ministry", '/departments/children'),
    card('Music Department', 'Using our voices and musical gifts to lead worship, encourage the congregation and share the message of hope.', '/images/anniversary_3.jpg', 'Explore Music Ministry', '/departments/music'),
  ]),
  'sabbath-school': ministry('Sabbath School/Personal Ministries', 'Growing together through Bible study, fellowship, and sharing the love of Jesus with our neighbours.', '/images/ministries/sabbathschool-400x356-1.webp', [
    ['Bible study', 'Explore Scripture together during Sabbath School and discover how its message applies to everyday life.'],
    ['Personal ministries', 'Share your faith through friendship, practical service, and caring for the needs of others.'],
  ]),
  youth: ministry('Youth Ministries', 'A community where young people can belong, explore the Bible, develop their gifts and serve with purpose.', '/images/play_grounds.jpg', [
    ['Faith and friendship', 'Discover Scripture together, ask questions and build friendships that encourage a growing relationship with Jesus.'],
    ['Clubs and leadership', 'Adventurer, Pathfinder and youth leadership activities encourage practical skills, responsibility and service. Contact the church for current groups and meeting arrangements.'],
    ['Service in action', 'Put compassion into practice through community activities and opportunities to support the wider church family.'],
  ]),
  women: ministry("Women's Ministry", 'Women supporting one another in faith, friendship and service through every season of life.', '/images/women_ministries.jpg', [
    ['Prayer and Bible study', 'Make space to pray, learn from Scripture and encourage one another in everyday discipleship.'],
    ['Care and encouragement', 'Build supportive friendships and look for practical ways to care for women, families and the community.'],
    ['Gifts and service', 'Discover opportunities to share your gifts, help organise activities and serve alongside others.'],
  ]),
  men: ministry("Men's Ministry", 'Men growing in faith and character, strengthening families and serving their neighbours.', '/images/district_games.jpg', [
    ['Growing together', 'Explore the Bible and encourage one another through prayer, conversation and shared responsibility.'],
    ['Faith at home', 'Reflect on how patience, integrity and care can shape our relationships and everyday choices.'],
    ['Practical service', 'Use your time and abilities to support church life and respond to needs in the community.'],
  ]),
  children: ministry("Children's Ministry", 'Helping children know that they are loved by Jesus and valued in our church family.', '/images/anniversary_2.jpg', [
    ['Discover the Bible', 'Bible stories, songs and age-appropriate activities help children discover the love and character of God.'],
    ['Learning with families', 'We encourage parents and carers to take part in the faith journey of their children. Ask the church about current classes and arrangements before your visit.'],
    ['Belonging and kindness', 'Children are encouraged to care for others, build friendships and take part in the life of the church.'],
  ]),
  music: ministry('Music Department', 'Bringing our gifts together in worship and sharing the hope of the gospel through music.', '/images/anniversary_3.jpg', [
    ['Worship together', 'Congregational singing and musical contributions help us reflect on Scripture, express gratitude and worship together.'],
    ['Develop your gifts', 'Singers and instrumentalists can ask about opportunities to learn, rehearse and contribute to worship.'],
    ['Serve with music', 'Share encouragement through music in church gatherings and community activities. Contact the church for current rehearsal arrangements.'],
  ]),
  events: page('Gather. Connect. Grow.', 'Find opportunities for worship, fellowship and service. Contact the church to confirm arrangements before attending a special activity.', '/images/anniversary_2.jpg', [
    card('Sabbath worship', 'Every Saturday. Sabbath School begins at 9:00 AM, followed by Divine Service at 11:00 AM. Visitors and families are welcome to join us for Bible study, prayer and worship.', '/images/anniversary_2.jpg', 'Plan your visit', '/contact'),
    card('Community service', 'Join others in putting faith into action through practical care and community activities. Ask the church about the next opportunity and how you can help.', '/images/district_games.jpg', 'Ask about volunteering', '/contact'),
    card('Youth fellowship', 'Connect with young people through faith, friendship and service. Our youth ministry can help you find a group and learn about current activities.', '/images/play_grounds.jpg', 'Meet the youth ministry', '/departments/youth'),
    card('Prayer and fellowship', 'Make space for prayer, encouragement and growing together in faith. Contact the church for current prayer gathering arrangements.', '/images/1.jpg', 'Ask about gatherings', '/contact'),
  ]),
  sermons: page('Make room for the Word.', 'Explore messages of faith, hope and everyday discipleship. Use the links below to request available recordings from the church.', '/images/anniversary_3.jpg', [
    card('Faith over fear', 'Reflect on the hope we find in Jesus and how trust in God can shape our response to uncertainty. Ask the church about available messages on this theme.', '/images/1.jpg', 'Request a recording', '/contact'),
    card('A life of service', 'Following Jesus leads us to notice the needs around us and respond with compassion. Explore what it means to live out faith in everyday acts of care.', '/images/district_games.jpg', 'Request a recording', '/contact'),
    card('The gift of Sabbath', 'Discover the invitation to rest, worship and reconnect with God and one another. Sabbath reminds us that our lives are held in His care.', '/images/anniversary_2.jpg', 'Request a recording', '/contact'),
  ]),
  gallery: page('Life in our church family.', 'Moments of worship, friendship and service. Select a photograph to take a closer look.', '', [
    card('Together in worship', 'Gathering as a church family for worship and fellowship.', '/images/anniversary_2.jpg'),
    card('District games', 'Friendship and community through shared activities.', '/images/district_games.jpg'),
    card('Celebrating together', 'A glimpse of our anniversary celebration.', '/images/anniversary_3.jpg'),
    card("Women's ministry", 'Growing together through friendship and service.', '/images/women_ministries.jpg'),
    card('Church community', 'A place to gather, worship and belong.', '/images/1.jpg'),
    card('Time to connect', 'Sharing time, activities and fellowship.', '/images/play_grounds.jpg'),
    card('Working together', 'People giving their time and gifts to church life.', '/images/anniversary committee.jpg'),
    card('Ministry in action', 'Serving and encouraging one another.', '/images/women_minitries_2.jpg'),
  ]),
  contact: {
    title: "Let's connect.", intro: 'Visiting for the first time, looking for a ministry or simply have a question? We would love to hear from you.',
    churchName: 'Chiraa District SDA Church', address: 'Chiraa, Ghana', phone: '', email: 'info@chiraasda.org',
    worshipTimes: 'Sabbath School: Saturday 9:00 AM\nDivine Service: Saturday 11:00 AM',
    visitTitle: 'You are welcome here', visitText: 'Join us for Sabbath worship and Bible study. You do not need to be a member to visit. If you need help finding the church, would like to know what to expect or have questions about activities for your family, please email us before your visit.',
    directionsLabel: 'Ask for directions', directionsUrl: 'mailto:info@chiraasda.org?subject=Directions%20to%20the%20church',
  },
}
