"use client";

import { FormEvent, useState } from "react";
import { Field, StoreShell } from "../components/store";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return <StoreShell><main className="contact-page"><div className="contact-heading"><p className="eyebrow">Contact Pebbles</p><h1>Let&apos;s talk <em>things.</em></h1><p>Questions about an order, delivery, or a piece you love? Our team is here to help.</p></div><div className="contact-layout"><section className="contact-details" aria-label="Contact information"><p className="eyebrow">Get in touch</p><a className="contact-detail" href="mailto:pebblesb356@gmail.com"><span>Email</span><strong>pebblesb356@gmail.com</strong><small>Send us a message</small></a><a className="contact-detail" href="tel:+916238013033"><span>Phone</span><strong>+91 62380 13033</strong><small>Call our team</small></a><a className="contact-detail contact-whatsapp" href="https://wa.me/916238013033" target="_blank" rel="noopener noreferrer"><span>WhatsApp</span><strong>Chat with us</strong><small>Opens WhatsApp</small></a><a className="contact-detail" href="https://www.instagram.com/pebblesboutique2024" target="_blank" rel="noopener noreferrer"><span>Instagram</span><strong>@pebblesboutique2024</strong><small>Follow our latest updates</small></a></section><section className="contact-form-section" aria-label="Send a message">{submitted ? <div className="contact-success" role="status"><p className="eyebrow">Message sent</p><h2>Thank you.</h2><p>We&apos;ve received your message and will reply within one business day.</p><button type="button" className="text-link" onClick={() => setSubmitted(false)}>Send another message</button></div> : <form onSubmit={submit}><div className="contact-form-heading"><p className="eyebrow">Write to us</p><h2>How can we help?</h2></div><Field label="Your name" name="name" /><Field label="Email address" name="email" type="email" /><label className="field"><span>Message</span><textarea name="message" required rows={5} placeholder="Tell us what you need help with" /></label><button className="button dark-button contact-submit" type="submit">Send message <span>↗</span></button><p className="form-note">We usually reply within one business day.</p></form>}</section></div></main></StoreShell>;
}
