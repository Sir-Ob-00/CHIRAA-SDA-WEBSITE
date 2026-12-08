import { useWebsiteContent } from '../../content/useWebsiteContent';
import { resolveStaticImage } from '../../content/staticImages';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchVerseOfTheDay } from '../api/verseApi';

  const Home = () => {
    const content = useWebsiteContent().home;
    const [currentVerse, setCurrentVerse] = useState({
      text: content.verse.verseText,
      reference: content.verse.reference
    });

    useEffect(() => {
      const getVerse = async () => {
        const verse = await fetchVerseOfTheDay();
        setCurrentVerse(verse);
      };
      if (content.verse.useDailyVerse) getVerse();
    }, [content.verse.useDailyVerse]);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-church-beige-light to-church-beige min-h-screen flex items-center">
        <div className="absolute inset-0 bg-church-text-dark opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start space-x-4 mb-6">
                <img 
                  src="/logos/Church logo.png" 
                  alt="Chiraa SDA Church Logo" 
                  className="h-16 w-16 rounded-full shadow-lg"
                />
                <div>
                  <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-serif text-church-text-dark leading-tight">
                    Welcome to Chiraa District
                  </h1>
                  <p className="text-xl font-sans text-church-text-dark opacity-80 mt-2">
                    Seventh-day Adventist Church
                  </p>
                </div>
              </div>
              
              <p className="text-lg font-sans text-church-text-dark opacity-90 mb-8 max-w-2xl">
                Join our loving community as we worship together, grow in faith, and serve our neighbors. 
                Experience God's love in a welcoming environment where everyone belongs.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link 
                  to="/events" 
                  className="bg-church-blue hover:bg-church-blue-dark text-church-text-light px-8 py-3 rounded-lg font-sans font-semibold transition-colors duration-200 shadow-lg hover:shadow-xl"
                >
                  Upcoming Events
                </Link>
                <Link 
                  to="/contact" 
                  className="bg-church-gold hover:bg-church-gold-light text-church-text-dark px-8 py-3 rounded-lg font-sans font-semibold transition-colors duration-200 shadow-lg hover:shadow-xl"
                >
                  Visit Us
                </Link>
              </div>
            </div>
            
            <div className="hidden lg:block">
              <div className="relative">
                <img 
                  src={resolveStaticImage('/images/1.jpg')} 
                  alt="Chiraa SDA Church" 
                  className="rounded-lg shadow-2xl w-full h-96 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pastor's Welcome Message */}
      <section className="py-16 bg-church-beige-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1">
              <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-6"> {content.pastorWelcome.heading} </h2>
              <div className="prose prose-lg font-sans text-church-text-dark opacity-90">
                <p className="mb-4"> {content.pastorWelcome.welcomeMessage} </p>
                <p className="mb-4"> {content.pastorWelcome.missionMessage} </p>
                <p className="font-semibold text-church-blue"> {content.pastorWelcome.blessing} </p>
              </div>
              <div className="mt-6">
                <p className="font-semibold font-subtitle text-church-text-dark"> {content.pastorWelcome.pastorName} </p>
                <p className="text-sm font-body text-church-text-dark opacity-70"> {content.pastorWelcome.pastorRole} </p>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <div className="relative">
                <img 
                  src={content.pastorWelcome.image} 
                  alt={content.pastorWelcome.imageDescription} 
                  className="rounded-lg shadow-xl w-full h-80 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent rounded-lg"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Events Preview */}
      <section className="py-16 bg-church-beige-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.upcomingEvents.heading} </h2>
            <p className="text-lg font-body text-church-text-dark opacity-80 max-w-2xl mx-auto"> {content.upcomingEvents.intro} </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
            {/* Event 1 - Camp Meeting 2025 */}
            <div className="bg-church-beige rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="h-48 overflow-hidden">
                <img 
                  src={content.upcomingEvents.campMeeting.image} 
                  alt={content.upcomingEvents.campMeeting.imageDescription} 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="bg-church-gold text-church-text-dark px-3 py-1 rounded-full text-sm font-button font-semibold"> {content.upcomingEvents.campMeeting.badge} </span>
                  <span className="text-church-text-dark opacity-60 text-sm font-body"> {content.upcomingEvents.campMeeting.date} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-3"> {content.upcomingEvents.campMeeting.title} </h3>
                <p className="font-body text-church-text-dark opacity-80 mb-4"> {content.upcomingEvents.campMeeting.description} </p>
                <div className="flex items-center justify-between">
                  <span className="text-church-blue font-semibold font-button text-sm"> {content.upcomingEvents.campMeeting.time} </span>
                  <Link to={content.upcomingEvents.campMeeting.link} className="text-church-blue hover:text-church-gold transition-colors font-button font-semibold text-sm"> {content.upcomingEvents.campMeeting.buttonLabel} </Link>
                </div>
              </div>
            </div>

            {/* Event 2 - Pathfinder Homecoming */}
            <div className="bg-church-beige rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="h-48 overflow-hidden">
                <img 
                  src={content.upcomingEvents.pathfinderHomecoming.image} 
                  alt={content.upcomingEvents.pathfinderHomecoming.imageDescription} 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="bg-church-blue text-church-text-light px-3 py-1 rounded-full text-sm font-button font-semibold"> {content.upcomingEvents.pathfinderHomecoming.badge} </span>
                  <span className="text-church-text-dark opacity-60 text-sm font-body"> {content.upcomingEvents.pathfinderHomecoming.date} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-3"> {content.upcomingEvents.pathfinderHomecoming.title} </h3>
                <p className="font-body text-church-text-dark opacity-80 mb-4"> {content.upcomingEvents.pathfinderHomecoming.description} </p>
                <div className="flex items-center justify-between">
                  <span className="text-church-blue font-semibold font-button text-sm"> {content.upcomingEvents.pathfinderHomecoming.time} </span>
                  <Link to={content.upcomingEvents.pathfinderHomecoming.link} className="text-church-blue hover:text-church-gold transition-colors font-button font-semibold text-sm"> {content.upcomingEvents.pathfinderHomecoming.buttonLabel} </Link>
                </div>
              </div>
            </div>

            {/* Event 3 - Sabbath Worship */}
            <div className="bg-church-beige rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
              <div className="h-48 overflow-hidden">
                <img 
                  src={content.upcomingEvents.sabbathWorship.image} 
                  alt={content.upcomingEvents.sabbathWorship.imageDescription} 
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="bg-church-olive text-church-text-light px-3 py-1 rounded-full text-sm font-button font-semibold"> {content.upcomingEvents.sabbathWorship.badge} </span>
                  <span className="text-church-text-dark opacity-60 text-sm font-body"> {content.upcomingEvents.sabbathWorship.date} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-3"> {content.upcomingEvents.sabbathWorship.title} </h3>
                <p className="font-body text-church-text-dark opacity-80 mb-4"> {content.upcomingEvents.sabbathWorship.description} </p>
                <div className="flex items-center justify-between">
                  <span className="text-church-blue font-semibold font-button text-sm"> {content.upcomingEvents.sabbathWorship.time} </span>
                  <Link to={content.upcomingEvents.sabbathWorship.link} className="text-church-blue hover:text-church-gold transition-colors font-button font-semibold text-sm"> {content.upcomingEvents.sabbathWorship.buttonLabel} </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="text-center">
            <Link 
              to={content.upcomingEvents.allEventsUrl} 
              className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-8 py-3 rounded-lg font-semibold font-button transition-all duration-300 transform hover:scale-105"
            > {content.upcomingEvents.allEventsLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Sermon */}
      <section className="py-16 bg-church-beige">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.featuredSermon.heading} </h2>
            <p className="text-lg font-body text-church-text-dark opacity-80"> {content.featuredSermon.intro} </p>
          </div>
          <div className="bg-church-beige rounded-2xl p-8 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <h3 className="text-2xl font-bold font-subtitle text-church-text-dark mb-4"> {content.featuredSermon.sermonTitle} </h3>
                <p className="font-body text-church-text-dark opacity-80 mb-6 leading-relaxed"> {content.featuredSermon.description} </p>
                <div className="space-y-2 mb-6">
                  <p className="font-body text-church-text-dark">
                    <span className="font-semibold"> {content.featuredSermon.speakerLabel} </span> {content.featuredSermon.speaker} </p>
                  <p className="font-body text-church-text-dark">
                    <span className="font-semibold"> {content.featuredSermon.dateLabel} </span> {content.featuredSermon.date} </p>
                  <p className="font-body text-church-text-dark">
                    <span className="font-semibold"> {content.featuredSermon.durationLabel} </span> {content.featuredSermon.duration} </p>
                </div>
                <Link 
                  to={content.featuredSermon.link} 
                  className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-6 py-3 rounded-lg font-semibold font-button transition-all duration-300"
                > {content.featuredSermon.buttonLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M19 10a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </Link>
              </div>
              <div>
                <div className="bg-church-blue rounded-xl p-8 text-center shadow-lg">
                  <div className="w-24 h-24 bg-church-gold rounded-full mx-auto mb-4 flex items-center justify-center">
                    <svg className="w-10 h-10 text-church-text-dark" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                  </div>
                  <p className="text-church-text-light font-body opacity-90"> {content.featuredSermon.playerLabel} </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bible Verse of the Day */}
      <section className="py-16 bg-church-blue">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-2xl font-bold font-subtitle text-church-text-light mb-6"> {content.verse.heading} </h3>
          <blockquote className="text-lg md:text-xl text-church-text-light italic font-quote mb-4">
            "{content.verse.useDailyVerse ? currentVerse.text : content.verse.verseText}"
          </blockquote>
          <cite className="text-church-gold font-semibold font-button">{content.verse.useDailyVerse ? currentVerse.reference : content.verse.reference}</cite>
        </div>
      </section>

      {/* Department Highlights */}
      <section className="py-16 bg-church-beige-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.ministries.heading} </h2>
            <p className="text-lg font-body text-church-text-dark opacity-80 max-w-2xl mx-auto"> {content.ministries.intro} </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Youth Ministry */}
            <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-church-blue rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl text-church-text-light"> {content.ministries.youth.icon} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.youth.title} </h3>
              </div>
              <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.youth.description} </p>
              <div className="text-center">
                <Link to={content.ministries.youth.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.youth.buttonLabel} </Link>
              </div>
            </div>

            {/* Women's Ministry */}
            <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-church-gold rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl text-church-text-dark"> {content.ministries.women.icon} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.women.title} </h3>
              </div>
              <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.women.description} </p>
              <div className="text-center">
                <Link to={content.ministries.women.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.women.buttonLabel} </Link>
              </div>
            </div>

            {/* Men's Ministry */}
            <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-church-olive rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl text-church-text-light"> {content.ministries.men.icon} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.men.title} </h3>
              </div>
              <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.men.description} </p>
              <div className="text-center">
                <Link to={content.ministries.men.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.men.buttonLabel} </Link>
              </div>
            </div>

            {/* Children's Ministry */}
            <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-church-blue rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl text-church-text-light"> {content.ministries.children.icon} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.children.title} </h3>
              </div>
              <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.children.description} </p>
              <div className="text-center">
                <Link to={content.ministries.children.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.children.buttonLabel} </Link>
              </div>
            </div>

            {/* Music Department */}
            <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-church-gold rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl text-church-text-dark"> {content.ministries.music.icon} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.music.title} </h3>
              </div>
              <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.music.description} </p>
              <div className="text-center">
                <Link to={content.ministries.music.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.music.buttonLabel} </Link>
              </div>
            </div>

            {/* Sabbath School Department */}
            <div className="bg-church-beige rounded-xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-church-olive rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-2xl text-church-text-light"> {content.ministries.sabbathSchool.icon} </span>
                </div>
                <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.ministries.sabbathSchool.title} </h3>
              </div>
              <p className="font-body text-church-text-dark opacity-80 mb-4 text-center"> {content.ministries.sabbathSchool.description} </p>
              <div className="text-center">
                <Link to={content.ministries.sabbathSchool.link} className="text-church-blue hover:text-church-gold font-button font-semibold transition-colors"> {content.ministries.sabbathSchool.buttonLabel} </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Photo Gallery Preview */}
      <section className="py-16 bg-church-beige-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.gallery.heading} </h2>
            <p className="text-lg font-body text-church-text-dark opacity-80"> {content.gallery.paragraph} </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
            {/* Gallery images */}
            {content.gallery.images.map((img, idx) => (
              <div key={idx} 
                className="aspect-square bg-church-beige rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 cursor-pointer relative group">
                  <img
                    src={img.src}
                    alt={img.alt}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
                  <span className="text-church-gold text-lg font-semibold">{img.alt}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center">
            <Link 
              to={content.gallery.link} 
              className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-8 py-3 rounded-lg font-semibold font-button transition-all duration-300 transform hover:scale-105"
            > {content.gallery.buttonLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Newsletter Signup */}
      <section className="py-16 bg-church-beige">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-4"> {content.newsletter.heading} </h2>
          <p className="text-lg font-body text-church-text-dark opacity-90 mb-8"> {content.newsletter.intro} </p>
          <div className="max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-4">
              <input 
                type="email" 
                placeholder={content.newsletter.emailPlaceholder}
                className="flex-1 px-4 py-3 rounded-lg font-body bg-church-beige-light text-church-text-dark border-2 border-church-gold focus:outline-none focus:ring-1 focus:ring-church-gold-dark"
              />
              <button className="bg-church-gold hover:bg-church-gold-dark text-church-text-dark px-6 py-3 rounded-lg font-semibold font-button transition-all duration-300 transform hover:scale-105"> {content.newsletter.subscribeLabel} </button>
            </div>
            <p className="text-sm font-body text-church-text-dark opacity-70 mt-3"> {content.newsletter.privacyNote} </p>
          </div>
        </div>
      </section>

      {/* Call to Worship Section */}
      <section className="py-16 bg-church-beige-light">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl p-8 lg:p-12">
            <div className="text-center">
              <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-dark mb-6"> {content.worship.heading} </h2>
              <p className="text-lg font-body text-church-text-dark opacity-80 mb-8 max-w-3xl mx-auto"> {content.worship.intro} </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-church-blue rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl text-church-text-light"> {content.worship.clockIcon} </span>
                  </div>
                  <h3 className="text-xl font-bold font-subtitle text-church-text-dark mb-2"> {content.worship.timesHeading} </h3>
                  <p className="font-body text-church-text-dark opacity-80"> {content.worship.sabbathSchool} <br/> {content.worship.divineService} <br/> {content.worship.worshipDay} </p>
                </div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-church-gold rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl text-church-text-dark"> {content.worship.locationIcon} </span>
                  </div>
                  <h3 className="text-xl font-bold font-sans text-church-text-dark mb-2"> {content.worship.locationHeading} </h3>
                  <p className="font-body text-church-text-dark opacity-80"> {content.worship.churchName} <br/> {content.worship.address} <br/>
                    <Link to={content.worship.directionsUrl} className="text-church-blue hover:text-church-gold transition-colors"> {content.worship.directionsLabel} </Link>
                  </p>
                </div>
              </div>
              <Link 
                to={content.worship.visitUrl} 
                className="inline-flex items-center bg-church-blue hover:bg-church-gold text-church-text-light hover:text-church-text-dark px-8 py-4 rounded-lg font-semibold font-sans text-lg transition-all duration-300 transform hover:scale-105"
              > {content.worship.visitLabel} <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Donation Call-to-Action */}
      <section className="py-16 bg-church-olive">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold font-title text-church-text-light mb-4"> {content.giving.heading} </h2>
          <p className="text-lg font-body text-church-text-light opacity-90 mb-8"> {content.giving.paragraph} </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              to={content.giving.link} 
              className="bg-church-gold hover:bg-church-gold-dark text-church-text-dark px-8 py-3 rounded-lg font-semibold font-sans transition-all duration-300 transform hover:scale-105"
            > {content.giving.buttonLabel} </Link>
            <Link 
              to={content.giving.link2} 
              className="border-2 border-church-text-light text-church-text-light hover:bg-church-text-light hover:text-church-olive px-8 py-3 rounded-lg font-semibold font-sans transition-all duration-300"
            > {content.giving.buttonLabel2} </Link>
          </div>
        </div>
      </section>


    </div>
  );
};

export default Home;
