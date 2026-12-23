
import { useState } from 'react'
import './App.css'

const programs = [
  {
    number: '01',
    title: 'GYM & FITNESS',
    description:
      'Build strength, improve endurance and achieve your fitness goals with structured workouts.',
    tag: 'STRENGTH TRAINING',
  },
  {
    number: '02',
    title: 'YOGA',
    description:
      'Find your balance with guided yoga sessions designed for your mind and body.',
    tag: 'MIND & BODY',
  },
  {
    number: '03',
    title: 'PERSONAL TRAINING',
    description:
      'Get individual attention and a training plan built around your personal goals.',
    tag: 'PERSONAL COACHING',
  },
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    interest: 'Gym & Fitness',
    message: '',
  })

  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const closeMenu = () => setMenuOpen(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setSubmitting(true)
    setSubmitted(false)
    setSubmitError('')

    try {
      const response = await fetch(
        'http://localhost:8081/api/leads/public',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            fullName: form.name.trim(),
            phone: form.phone.trim(),
            interestedIn: form.interest,
            message: form.message.trim(),
          }),
        }
      )

      if (!response.ok) {
        throw new Error(
          'Unable to submit your enquiry. Please try again.'
        )
      }

      setSubmitted(true)

      setForm({
        name: '',
        phone: '',
        interest: 'Gym & Fitness',
        message: '',
      })
    } catch (error) {
      setSubmitError(
        error.message || 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="website">
      <header className="navbar">
        <a href="#home" className="brand" onClick={closeMenu}>
          <span className="brand-mark">FF</span>
          <span className="brand-name">
            FITNESS <strong>FREAK</strong>
            <small>TRAIN HARD. LIVE STRONG.</small>
          </span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? '×' : '☰'}
        </button>

        <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#programs" onClick={closeMenu}>Programs</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <a href="#contact" className="nav-cta" onClick={closeMenu}>
            JOIN US <span>↗</span>
          </a>
        </nav>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-line"></span>
              YOUR FITNESS. YOUR JOURNEY.
            </div>

            <h1>
              BUILT BY
              <br />
              <span>DISCIPLINE.</span>
              <br />
              DEFINED BY
              <br />
              <span>STRENGTH.</span>
            </h1>

            <p>
              More than a workout. It's a lifestyle.
              Start your journey towards a stronger,
              healthier and more confident you.
            </p>

            <div className="hero-actions">
              <a href="#contact" className="primary-button">
                START YOUR JOURNEY <span>↗</span>
              </a>
              <a href="#programs" className="text-button">
                EXPLORE PROGRAMS →
              </a>
            </div>

            <div className="hero-note">
              <span className="note-dot"></span>
              YOUR NEXT CHAPTER STARTS HERE
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-glow"></div>
            <div className="hero-circle circle-one"></div>
            <div className="hero-circle circle-two"></div>
            <div className="hero-letter">FF</div>
            <div className="hero-stamp">
              <strong>NO</strong>
              <strong>EXCUSES.</strong>
              <span>ONLY PROGRESS.</span>
            </div>
            <div className="hero-vertical-text">
              FITNESS FREAK • EST. FOR YOUR GOALS
            </div>
          </div>

          <div className="hero-bottom">
            <span>STRENGTH</span>
            <span>·</span>
            <span>DISCIPLINE</span>
            <span>·</span>
            <span>CONSISTENCY</span>
          </div>
        </section>

        <section className="intro-strip">
          <p>DON'T WISH FOR IT.</p>
          <p className="intro-highlight">WORK FOR IT.</p>
          <span>FITNESS FREAK</span>
        </section>

        <section
          className="programs-section section-padding"
          id="programs"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line"></span>
                WHAT WE OFFER
              </div>
              <h2>FIND YOUR <span>STRENGTH.</span></h2>
            </div>
            <p>
              Whatever your goal, we have a place for you.
              Find the program that moves you forward.
            </p>
          </div>

          <div className="program-grid">
            {programs.map((program) => (
              <article className="program-card" key={program.number}>
                <div className="program-top">
                  <span>{program.number}</span>
                  <span className="program-arrow">↗</span>
                </div>
                <div className="program-line"></div>
                <span className="program-tag">{program.tag}</span>
                <h3>{program.title}</h3>
                <p>{program.description}</p>
                <a href="#contact">ENQUIRE NOW →</a>
              </article>
            ))}
          </div>
        </section>

        <section className="about-section section-padding" id="about">
          <div className="about-visual">
            <div className="about-frame">
              <span className="about-big-text">STRONG</span>
              <span className="about-small-text">
                MIND. BODY. DISCIPLINE.
              </span>
              <span className="about-number">FF / 01</span>
            </div>
          </div>

          <div className="about-content">
            <div className="eyebrow">
              <span className="eyebrow-line"></span>
              WHY FITNESS FREAK
            </div>
            <h2>
              YOUR GOALS.
              <br />
              <span>OUR COMMITMENT.</span>
            </h2>
            <p>
              Every fitness journey is different. At Fitness Freak,
              we believe in consistent effort, the right guidance
              and a supportive environment that helps you become
              your strongest self.
            </p>

            <div className="benefit-list">
              <div><span>01</span> Training for different fitness goals</div>
              <div><span>02</span> Guided gym and yoga sessions</div>
              <div><span>03</span> Personal training options</div>
              <div><span>04</span> A community that motivates you</div>
            </div>

            <a href="#contact" className="primary-button">
              GET STARTED <span>↗</span>
            </a>
          </div>
        </section>

        <section className="cta-section">
          <div className="eyebrow">
            <span className="eyebrow-line"></span>
            THE TIME IS NOW
          </div>
          <h2>
            STOP WAITING.
            <br />
            <span>START BECOMING.</span>
          </h2>
          <p>
            Your stronger version is waiting. Take the first step today.
          </p>
          <a href="#contact" className="primary-button">
            JOIN FITNESS FREAK <span>↗</span>
          </a>
        </section>

        <section
          className="contact-section section-padding"
          id="contact"
        >
          <div className="contact-info">
            <div className="eyebrow">
              <span className="eyebrow-line"></span>
              LET'S GET STARTED
            </div>
            <h2>
              READY TO
              <br />
              <span>MAKE A CHANGE?</span>
            </h2>
            <p>
              Tell us what you're looking for.
              Our team can help you explore the right program.
            </p>
            <div className="contact-note">
              <span>FITNESS FREAK</span>
              <small>YOUR FITNESS JOURNEY STARTS HERE.</small>
            </div>
          </div>

          <form className="enquiry-form" onSubmit={handleSubmit}>
            <h3>ENQUIRE NOW</h3>
            <p>Fill in your details and take the first step.</p>

            <label htmlFor="name">YOUR NAME</label>
            <input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              required
              maxLength={150}
            />

            <label htmlFor="phone">PHONE NUMBER</label>
            <input
              id="phone"
              type="tel"
              placeholder="Enter your phone number"
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value })
              }
              pattern="[+]?[0-9]{10,15}"
              title="Enter a valid phone number with 10 to 15 digits."
              required
            />

            <label htmlFor="interest">I'M INTERESTED IN</label>
            <select
              id="interest"
              value={form.interest}
              onChange={(e) =>
                setForm({ ...form, interest: e.target.value })
              }
            >
              <option>Gym & Fitness</option>
              <option>Yoga</option>
              <option>Personal Training</option>
              <option>Group Fitness</option>
            </select>

            <label htmlFor="message">MESSAGE (OPTIONAL)</label>
            <textarea
              id="message"
              placeholder="Tell us about your fitness goals"
              rows="3"
              value={form.message}
              onChange={(e) =>
                setForm({ ...form, message: e.target.value })
              }
              maxLength={2000}
            />

            <button
              type="submit"
              className="primary-button form-button"
              disabled={submitting}
            >
              {submitting ? 'SENDING...' : 'SEND ENQUIRY'} <span>↗</span>
            </button>

            {submitted && (
              <p className="form-success" role="status">
                Thank you! Your enquiry has been submitted successfully.
                Our team will contact you soon.
              </p>
            )}

            {submitError && (
              <p className="form-error" role="alert">
                {submitError}
              </p>
            )}
          </form>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="brand">
          <span className="brand-mark">FF</span>
          <span className="brand-name">
            FITNESS <strong>FREAK</strong>
            <small>TRAIN HARD. LIVE STRONG.</small>
          </span>
        </a>
        <p>
          &copy; {new Date().getFullYear()} Fitness Freak. All rights reserved.
        </p>
        <a href="#home" className="back-top">
          BACK TO TOP ↑
        </a>
      </footer>
    </div>
  )
}

export default App
