"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const slides = [
  {
    image: "/images/campaigns/hero-gourmet.jpg",
    eyebrow: "WELCOME TO NUURMART",
    title: "Naturally Good.",
    subtitle: "Fresh Choices, Better Living.",
    description:
      "Discover carefully selected grocery essentials."
  },
  {
    image: "/images/campaigns/organic-market.jpg",
    eyebrow: "PURE & THOUGHTFUL",
    title: "Goodness in Every Choice.",
    subtitle: "Everyday Essentials.",
    description:
      "Explore natural ingredients and pantry favourites."
  },
  {
    image: "/images/campaigns/healthy-food.jpg",
    eyebrow: "THE NUURMART COLLECTION",
    title: "Eat Well. Live Well.",
    subtitle: "Made for Your Everyday.",
    description:
      "Find wholesome products for your daily routine."
  }
];

export function PremiumHero() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive(current => (current + 1) % slides.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, []);

  function move(delta: number) {
    setActive(current => (
      current + delta + slides.length
    ) % slides.length);
  }

  return (
    <section className="nmr-hero" aria-label="Featured promotions">
      <div className="nmr-container nmr-hero-grid">
        <div className="nmr-main-banner">
          {slides.map((slide, index) => (
            <div
              className={`nmr-slide ${
                index === active ? "nmr-slide-active" : ""
              }`}
              key={slide.image}
              aria-hidden={index !== active}
            >
              <Image
                src={slide.image}
                alt={slide.title}
                fill
                priority={index === 0}
                sizes="(max-width: 800px) 100vw, 70vw"
                className="nmr-slide-image"
              />

              <div className="nmr-slide-shade"/>

              <div className="nmr-slide-content">
                <span>{slide.eyebrow}</span>
                <h1>{slide.title}</h1>
                <h2>{slide.subtitle}</h2>
                <p>{slide.description}</p>
                <Link
                  href="/collections"
                  tabIndex={index === active ? 0 : -1}
                >
                  Shop Now <ArrowRight size={17}/>
                </Link>
              </div>
            </div>
          ))}

          <button
            type="button"
            className="nmr-hero-arrow nmr-hero-prev"
            onClick={() => move(-1)}
            aria-label="Previous banner"
          >
            <ArrowLeft size={19}/>
          </button>

          <button
            type="button"
            className="nmr-hero-arrow nmr-hero-next"
            onClick={() => move(1)}
            aria-label="Next banner"
          >
            <ArrowRight size={19}/>
          </button>

          <div className="nmr-slider-dots">
            {slides.map((slide, index) => (
              <button
                key={slide.image}
                type="button"
                onClick={() => setActive(index)}
                className={index === active ? "active" : ""}
                aria-label={`Show banner ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <Link href="/collections" className="nmr-side-banner">
          <Image
            src="/images/campaigns/organic-market.jpg"
            alt="NuurMart natural grocery collection"
            fill
            sizes="(max-width: 800px) 100vw, 30vw"
          />
          <div className="nmr-side-shade"/>
          <div className="nmr-side-content">
            <span>DISCOVER NUURMART</span>
            <h2>Better Food.<br/>Better Everyday.</h2>
            <p>Explore our naturally inspired collection.</p>
            <strong>
              Explore Collection <ArrowRight size={17}/>
            </strong>
          </div>
        </Link>
      </div>
    </section>
  );
}
