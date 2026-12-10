import { resolveStaticImages } from './staticImages.js'

// Base Home content, extended by managedDefaults.js for the current website.
export const homeDefaults = resolveStaticImages({
  "pastorWelcome": {
    "heading": "A Message from Our District Pastor",
    "welcomeMessage": "\"Welcome to the Chiraa District of SDA Church family! We are blessed to have you join us in our journey of faith, fellowship, and service to our Lord Jesus Christ.\"",
    "missionMessage": "\"Our district is committed to nurturing spiritual growth, building strong community bonds, and reaching out to those in need. Together, we strive to live according to God's word and share His love with all.\"",
    "blessing": "\"May God bless you abundantly as you worship and serve with us.\"",
    "pastorName": "Pastor Kyeremeh",
    "pastorRole": "District Pastor, Chiraa District",
    "image": "/images/ps. kyeremeh_District_Pastor.jpg",
    "imageDescription": "Pastor Kyeremeh - District Pastor"
  },
  "upcomingEvents": {
    "heading": "Upcoming Events",
    "intro": "Join us for these exciting upcoming events and activities in our church community.",
    "campMeeting": {
      "image": "/images/upcoming/Camp Meetig 2025 .jpg",
      "imageDescription": "Camp Meeting 2025",
      "badge": "Coming Soon",
      "date": "2025",
      "title": "Camp Meeting 2025",
      "description": "Join us for our annual camp meeting featuring inspiring speakers, fellowship, and spiritual growth opportunities.",
      "time": "Multi-Day Event",
      "link": "/events",
      "buttonLabel": "Learn More →"
    },
    "pathfinderHomecoming": {
      "image": "/images/upcoming/PF Homecoming 25.jpg",
      "imageDescription": "Pathfinder Homecoming 2025",
      "badge": "Upcoming",
      "date": "2025",
      "title": "Pathfinder Day/Homecoming 2025",
      "description": "A special celebration for our Pathfinder Club members, featuring activities, fellowship, and spiritual growth and a packed program to welcome our pioneers.",
      "time": "Youth Event",
      "link": "/events",
      "buttonLabel": "Learn More →"
    },
    "sabbathWorship": {
      "image": "/images/anniversary_2.jpg",
      "imageDescription": "Sabbath Worship Service",
      "badge": "Every Sabbath",
      "date": "Weekly",
      "title": "Sabbath Worship Service",
      "description": "Join us for our weekly Sabbath worship service featuring inspiring music, fellowship, and biblical teaching.",
      "time": "9:00 AM - 12:30 PM",
      "link": "/contact",
      "buttonLabel": "Visit Us →"
    },
    "allEventsUrl": "/events",
    "allEventsLabel": "See All Events"
  },
  "featuredSermon": {
    "heading": "Featured Sermon",
    "intro": "Listen to our latest message and be inspired in your faith journey.",
    "sermonTitle": "\"Faith Over Fear\"",
    "description": "In times of uncertainty, God calls us to trust in His perfect plan. Discover how faith can overcome fear and lead us to victory in Christ.",
    "speakerLabel": "Speaker:",
    "speaker": "Pastor Isaac Kyeremeh",
    "dateLabel": "Date:",
    "date": "January 20, 2025",
    "durationLabel": "Duration:",
    "duration": "45 minutes",
    "link": "/sermons",
    "buttonLabel": "Listen Now",
    "playerLabel": "Audio/Video Player"
  },
  "verse": {
    "heading": "Verse of the Day",
    "useDailyVerse": true,
    "verseText": "For God so loved the world that he gave his one and only Son.",
    "reference": "John 3:16"
  },
  "ministries": {
    "heading": "Our Ministries",
    "intro": "Discover the various ministries and departments that make up our vibrant church community.",
    "youth": {
      "icon": "🎆",
      "title": "Youth Ministry",
      "description": "Empowering young people to grow in faith, leadership, and service to God and community.",
      "link": "/departments/youth",
      "buttonLabel": "Learn More →"
    },
    "women": {
      "icon": "🌸",
      "title": "Women's Ministry",
      "description": "Supporting and encouraging women in their spiritual journey and personal growth.",
      "link": "/departments/women",
      "buttonLabel": "Learn More →"
    },
    "men": {
      "icon": "🤝",
      "title": "Men's Ministry",
      "description": "Building strong Christian men and leaders through fellowship and discipleship.",
      "link": "/departments/men",
      "buttonLabel": "Learn More →"
    },
    "children": {
      "icon": "🌈",
      "title": "Children's Ministry",
      "description": "Nurturing young hearts and minds in the love and knowledge of Jesus Christ.",
      "link": "/departments/children",
      "buttonLabel": "Learn More →"
    },
    "music": {
      "icon": "🎵",
      "title": "Music Department",
      "description": "Leading worship through music and inspiring hearts to praise and glorify God.",
      "link": "/departments/music",
      "buttonLabel": "Learn More →"
    },
    "sabbathSchool": {
      "icon": "🏕️",
      "title": "Sabbath School Department",
      "description": "Aims to nurture faith through Bible study, fellowship, and community outreach, with a strong emphasis on making disciples for Jesus Christ.",
      "link": "/departments/pathfinder",
      "buttonLabel": "Learn More →"
    }
  },
  "gallery": {
    "heading": "Church Life Gallery",
    "paragraph": "Glimpses of our vibrant church community in action.",
    "images": [
      {
        "src": "/images/district_games.jpg",
        "alt": "District Games"
      },
      {
        "src": "/images/anniversary committee.jpg",
        "alt": "Anniversary Committee"
      },
      {
        "src": "/images/play_grounds.jpg",
        "alt": "District Games Playground"
      },
      {
        "src": "/images/women_ministries.jpg",
        "alt": "Women Ministries"
      },
      {
        "src": "/images/anniversary_2.jpg",
        "alt": "Anniversary Celebration"
      },
      {
        "src": "/images/1.jpg",
        "alt": "Anniversary Celebration"
      }
    ],
    "link": "/gallery",
    "buttonLabel": "View Full Gallery"
  },
  "newsletter": {
    "heading": "Stay Connected",
    "intro": "Subscribe to our newsletter and never miss important updates, events, and inspirational messages.",
    "emailPlaceholder": "Enter your email address",
    "subscribeLabel": "Subscribe",
    "privacyNote": "We respect your privacy. Unsubscribe at any time."
  },
  "worship": {
    "heading": "Join Us for Worship",
    "intro": "You're warmly invited to join our church family every Sabbath for worship, fellowship, and spiritual growth.",
    "clockIcon": "🕰️",
    "timesHeading": "Worship Times",
    "sabbathSchool": "Sabbath School: 9:00 AM",
    "divineService": "Divine Service: 11:00 AM",
    "worshipDay": "Every Saturday",
    "locationIcon": "📍",
    "locationHeading": "Location",
    "churchName": "Chiraa SDA Central Church",
    "address": "Chiraa District, Ghana",
    "directionsUrl": "/contact",
    "directionsLabel": "Get Directions",
    "visitUrl": "/contact",
    "visitLabel": "Plan Your Visit"
  },
  "giving": {
    "heading": "Support Our Ministry",
    "paragraph": "Your generous giving helps us continue our mission of sharing God's love and serving our community.",
    "link": "/donate",
    "buttonLabel": "Give Online",
    "link2": "/contact",
    "buttonLabel2": "Other Ways to Give"
  }
})
