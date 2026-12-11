import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Save, ExternalLink, CheckCircle2, Globe } from 'lucide-react';
import api from '../api/client';
import { Card, ImageUploadField, Input, PageHeader } from '../components/UI';

const TABS = [
  { id: 'hero', label: 'Hero Banners' },
  { id: 'about', label: 'About & Leadership' },
  { id: 'academics', label: 'Academics & Campuses' },
  { id: 'gallery', label: 'Gallery & Highlights' },
  { id: 'community', label: 'Testimonials, Careers & Social' },
  { id: 'theme', label: 'UI Theme, Texts & Contact' },
];

export default function WebsiteCMSPage() {
  const [content, setContent] = useState(null);
  const [tab, setTab] = useState('hero');
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState('');

  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5174';

  useEffect(() => {
    api.get('/website-content').then((res) => setContent(res.data));
  }, []);

  const saveAll = async () => {
    setSaving(true);
    setSavedBanner('');
    try {
      const { data } = await api.put('/website-content', content);
      setContent(data);
      setSavedBanner('Public website content, photos, theme colors & texts published live!');
      window.__erpToast?.success('Website CMS published live!');
    } finally {
      setSaving(false);
    }
  };

  if (!content) {
    return <div className="p-6 text-sm font-semibold text-slate-500">Loading Website CMS...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dynamic Website & Photo Manager (CMS)"
        subtitle="Manage every section, photo, testimonial, career opening & social link of the public school website"
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href={publicSiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <ExternalLink className="h-4 w-4" /> Preview Public Website
            </a>
            <button
              onClick={saveAll}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? 'Publishing...' : 'Publish Changes to Website'}
            </button>
          </div>
        }
      />

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {savedBanner}
        </div>
      )}

      {/* CMS Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.id
                ? 'bg-[#122659] text-white shadow'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. Hero Carousel Slides */}
      {tab === 'hero' && (
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900">Hero Banner Carousel Slides</h3>
            <button
              onClick={() =>
                setContent({
                  ...content,
                  heroSlides: [
                    ...(content.heroSlides || []),
                    { title: 'New Banner Slide', subtitle: '', ctaText: 'Learn More', ctaLink: '#admissions', imageUrl: '' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3.5 py-2 text-xs font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Add Slide
            </button>
          </div>
          {(content.heroSlides || []).map((slide, idx) => (
            <div key={idx} className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex justify-between">
                <span className="text-xs font-extrabold text-slate-500">Slide #{idx + 1}</span>
                <button
                  onClick={() =>
                    setContent({
                      ...content,
                      heroSlides: content.heroSlides.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <ImageUploadField
                label="Banner Photo"
                value={slide.imageUrl}
                onChange={(url) => {
                  const next = [...content.heroSlides];
                  next[idx].imageUrl = url;
                  setContent({ ...content, heroSlides: next });
                }}
                folder="website-banners"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Headline"
                  value={slide.title || ''}
                  onChange={(e) => {
                    const next = [...content.heroSlides];
                    next[idx].title = e.target.value;
                    setContent({ ...content, heroSlides: next });
                  }}
                />
                <Input
                  label="Subtitle"
                  value={slide.subtitle || ''}
                  onChange={(e) => {
                    const next = [...content.heroSlides];
                    next[idx].subtitle = e.target.value;
                    setContent({ ...content, heroSlides: next });
                  }}
                />
                <Input
                  label="Button Text"
                  value={slide.ctaText || ''}
                  onChange={(e) => {
                    const next = [...content.heroSlides];
                    next[idx].ctaText = e.target.value;
                    setContent({ ...content, heroSlides: next });
                  }}
                />
                <Input
                  label="Button Link (e.g. #admissions)"
                  value={slide.ctaLink || ''}
                  onChange={(e) => {
                    const next = [...content.heroSlides];
                    next[idx].ctaLink = e.target.value;
                    setContent({ ...content, heroSlides: next });
                  }}
                />
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* 2. About, Mission, Vision, Founder & Principal */}
      {tab === 'about' && (
        <Card className="space-y-4 p-5">
          <h3 className="text-base font-extrabold text-slate-900">About Us, Mission, Vision & Leadership</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ImageUploadField
              label="Founder Photo"
              value={content.about?.founderPhoto}
              onChange={(url) => setContent({ ...content, about: { ...content.about, founderPhoto: url } })}
              folder="leadership"
            />
            <ImageUploadField
              label="Principal Photo"
              value={content.about?.principalPhoto}
              onChange={(url) => setContent({ ...content, about: { ...content.about, principalPhoto: url } })}
              folder="leadership"
            />
            <Input
              label="About Title"
              value={content.about?.title || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, title: e.target.value } })}
            />
            <Input
              label="School Mission"
              value={content.about?.mission || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, mission: e.target.value } })}
            />
            <Input
              label="School Vision"
              value={content.about?.vision || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, vision: e.target.value } })}
            />
            <Input
              label="Founder Name"
              value={content.about?.founderName || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, founderName: e.target.value } })}
            />
            <Input
              label="Founder Message"
              value={content.about?.founderMessage || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, founderMessage: e.target.value } })}
            />
            <Input
              label="Principal Name"
              value={content.about?.principalName || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, principalName: e.target.value } })}
            />
            <Input
              label="Principal Message"
              value={content.about?.principalMessage || ''}
              onChange={(e) => setContent({ ...content, about: { ...content.about, principalMessage: e.target.value } })}
            />
          </div>
        </Card>
      )}

      {/* 3. Academic Stages & Campuses */}
      {tab === 'academics' && (
        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Academic Stages (Steps to Excellence)</h3>
              <button
                onClick={() =>
                  setContent({
                    ...content,
                    academicStages: [
                      ...(content.academicStages || []),
                      { title: 'New Wing', ageGroup: '', description: '', imageUrl: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Stage
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(content.academicStages || []).map((st, idx) => (
                <div key={idx} className="space-y-2.5 rounded-2xl border p-4">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-slate-500">Stage #{idx + 1}</span>
                    <button
                      onClick={() =>
                        setContent({
                          ...content,
                          academicStages: content.academicStages.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <ImageUploadField
                    label={`${st.title || 'Stage'} Photo`}
                    value={st.imageUrl}
                    onChange={(url) => {
                      const next = [...content.academicStages];
                      next[idx].imageUrl = url;
                      setContent({ ...content, academicStages: next });
                    }}
                    folder="academics"
                  />
                  <Input
                    label="Title"
                    value={st.title || ''}
                    onChange={(e) => {
                      const next = [...content.academicStages];
                      next[idx].title = e.target.value;
                      setContent({ ...content, academicStages: next });
                    }}
                  />
                  <Input
                    label="Age Group / Classes"
                    value={st.ageGroup || ''}
                    onChange={(e) => {
                      const next = [...content.academicStages];
                      next[idx].ageGroup = e.target.value;
                      setContent({ ...content, academicStages: next });
                    }}
                  />
                  <Input
                    label="Description"
                    value={st.description || ''}
                    onChange={(e) => {
                      const next = [...content.academicStages];
                      next[idx].description = e.target.value;
                      setContent({ ...content, academicStages: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Campuses Directory & Photos</h3>
              <button
                onClick={() =>
                  setContent({
                    ...content,
                    campuses: [
                      ...(content.campuses || []),
                      { name: 'New Campus', address: '', phone: '', email: '', imageUrl: '', description: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Campus
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(content.campuses || []).map((camp, idx) => (
                <div key={idx} className="space-y-2.5 rounded-2xl border p-4">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-slate-500">Campus #{idx + 1}</span>
                    <button
                      onClick={() =>
                        setContent({
                          ...content,
                          campuses: content.campuses.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <ImageUploadField
                    label="Campus Photo"
                    value={camp.imageUrl}
                    onChange={(url) => {
                      const next = [...content.campuses];
                      next[idx].imageUrl = url;
                      setContent({ ...content, campuses: next });
                    }}
                    folder="campuses"
                  />
                  <Input
                    label="Campus Name"
                    value={camp.name || ''}
                    onChange={(e) => {
                      const next = [...content.campuses];
                      next[idx].name = e.target.value;
                      setContent({ ...content, campuses: next });
                    }}
                  />
                  <Input
                    label="Address"
                    value={camp.address || ''}
                    onChange={(e) => {
                      const next = [...content.campuses];
                      next[idx].address = e.target.value;
                      setContent({ ...content, campuses: next });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Phone"
                      value={camp.phone || ''}
                      onChange={(e) => {
                        const next = [...content.campuses];
                        next[idx].phone = e.target.value;
                        setContent({ ...content, campuses: next });
                      }}
                    />
                    <Input
                      label="Email"
                      value={camp.email || ''}
                      onChange={(e) => {
                        const next = [...content.campuses];
                        next[idx].email = e.target.value;
                        setContent({ ...content, campuses: next });
                      }}
                    />
                  </div>
                  <Input
                    label="Description"
                    value={camp.description || ''}
                    onChange={(e) => {
                      const next = [...content.campuses];
                      next[idx].description = e.target.value;
                      setContent({ ...content, campuses: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 4. Photo Gallery & Highlights */}
      {tab === 'gallery' && (
        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Campus Photo Gallery</h3>
              <button
                onClick={() =>
                  setContent({
                    ...content,
                    gallery: [
                      ...(content.gallery || []),
                      { title: 'Campus Moment', category: 'Events', imageUrl: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Gallery Photo
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {(content.gallery || []).map((g, idx) => (
                <div key={idx} className="space-y-2 rounded-2xl border p-3.5">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-slate-500">Photo #{idx + 1}</span>
                    <button
                      onClick={() =>
                        setContent({ ...content, gallery: content.gallery.filter((_, i) => i !== idx) })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <ImageUploadField
                    value={g.imageUrl}
                    onChange={(url) => {
                      const next = [...content.gallery];
                      next[idx].imageUrl = url;
                      setContent({ ...content, gallery: next });
                    }}
                    folder="gallery"
                  />
                  <Input
                    label="Caption / Title"
                    value={g.title || ''}
                    onChange={(e) => {
                      const next = [...content.gallery];
                      next[idx].title = e.target.value;
                      setContent({ ...content, gallery: next });
                    }}
                  />
                  <Input
                    label="Category"
                    value={g.category || ''}
                    onChange={(e) => {
                      const next = [...content.gallery];
                      next[idx].category = e.target.value;
                      setContent({ ...content, gallery: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Website Key Highlights (Counters)</h3>
              <button
                onClick={() =>
                  setContent({
                    ...content,
                    highlights: [...(content.highlights || []), { label: 'Achievement', value: '100%' }],
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Highlight
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(content.highlights || []).map((h, idx) => (
                <div key={idx} className="space-y-2 rounded-2xl border p-3">
                  <div className="flex justify-end">
                    <button
                      onClick={() =>
                        setContent({
                          ...content,
                          highlights: content.highlights.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <Input
                    label="Value (e.g. 100%)"
                    value={h.value || ''}
                    onChange={(e) => {
                      const next = [...content.highlights];
                      next[idx].value = e.target.value;
                      setContent({ ...content, highlights: next });
                    }}
                  />
                  <Input
                    label="Label"
                    value={h.label || ''}
                    onChange={(e) => {
                      const next = [...content.highlights];
                      next[idx].label = e.target.value;
                      setContent({ ...content, highlights: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 5. Testimonials, Careers & Social Links */}
      {tab === 'community' && (
        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Parent & Alumni Testimonials</h3>
              <button
                onClick={() =>
                  setContent({
                    ...content,
                    testimonials: [
                      ...(content.testimonials || []),
                      { name: '', role: 'Parent', quote: '', photoUrl: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Testimonial
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(content.testimonials || []).map((t, idx) => (
                <div key={idx} className="space-y-2.5 rounded-2xl border p-4">
                  <div className="flex justify-between">
                    <span className="text-xs font-bold text-slate-500">Testimonial #{idx + 1}</span>
                    <button
                      onClick={() =>
                        setContent({
                          ...content,
                          testimonials: content.testimonials.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <ImageUploadField
                    label="Photo (Optional)"
                    value={t.photoUrl}
                    onChange={(url) => {
                      const next = [...content.testimonials];
                      next[idx].photoUrl = url;
                      setContent({ ...content, testimonials: next });
                    }}
                    folder="testimonials"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Name"
                      value={t.name || ''}
                      onChange={(e) => {
                        const next = [...content.testimonials];
                        next[idx].name = e.target.value;
                        setContent({ ...content, testimonials: next });
                      }}
                    />
                    <Input
                      label="Role / Relation"
                      value={t.role || ''}
                      onChange={(e) => {
                        const next = [...content.testimonials];
                        next[idx].role = e.target.value;
                        setContent({ ...content, testimonials: next });
                      }}
                    />
                  </div>
                  <Input
                    label="Quote"
                    value={t.quote || ''}
                    onChange={(e) => {
                      const next = [...content.testimonials];
                      next[idx].quote = e.target.value;
                      setContent({ ...content, testimonials: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Current Career Openings</h3>
              <button
                onClick={() =>
                  setContent({
                    ...content,
                    careers: [
                      ...(content.careers || []),
                      { title: 'New Position', department: 'Academics', type: 'Full-Time', description: '', isActive: true },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-[#122659] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Job Opening
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(content.careers || []).map((job, idx) => (
                <div key={idx} className="space-y-2.5 rounded-2xl border p-4">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={job.isActive !== false}
                        onChange={(e) => {
                          const next = [...content.careers];
                          next[idx].isActive = e.target.checked;
                          setContent({ ...content, careers: next });
                        }}
                      />
                      Active Listing
                    </label>
                    <button
                      onClick={() =>
                        setContent({
                          ...content,
                          careers: content.careers.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      label="Job Title"
                      value={job.title || ''}
                      onChange={(e) => {
                        const next = [...content.careers];
                        next[idx].title = e.target.value;
                        setContent({ ...content, careers: next });
                      }}
                    />
                    <Input
                      label="Department"
                      value={job.department || ''}
                      onChange={(e) => {
                        const next = [...content.careers];
                        next[idx].department = e.target.value;
                        setContent({ ...content, careers: next });
                      }}
                    />
                    <Input
                      label="Type"
                      value={job.type || ''}
                      onChange={(e) => {
                        const next = [...content.careers];
                        next[idx].type = e.target.value;
                        setContent({ ...content, careers: next });
                      }}
                    />
                  </div>
                  <Input
                    label="Description"
                    value={job.description || ''}
                    onChange={(e) => {
                      const next = [...content.careers];
                      next[idx].description = e.target.value;
                      setContent({ ...content, careers: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-700" />
              <h3 className="text-base font-extrabold text-slate-900">Social Media Links (Shown in Website Footer)</h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {['facebook', 'instagram', 'youtube', 'twitter'].map((net) => (
                <Input
                  key={net}
                  label={net.charAt(0).toUpperCase() + net.slice(1)}
                  placeholder={`https://${net}.com/...`}
                  value={content.socialLinks?.[net] || ''}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      socialLinks: { ...(content.socialLinks || {}), [net]: e.target.value },
                    })
                  }
                />
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 6. UI Theme Colors, Texts & Contact Page Configuration */}
      {tab === 'theme' && (
        <Card className="space-y-5 p-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              UI Theme Colors, Navbar/Footer Texts & Contact Section (Super Admin Dynamic Control)
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Customize public website colors, announcement bar, contact headline, office hours & footer text live.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Primary Theme Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={content.uiConfig?.primaryColor || '#0B3B78'}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      uiConfig: { ...(content.uiConfig || {}), primaryColor: e.target.value },
                    })
                  }
                  className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300"
                />
                <Input
                  className="flex-1"
                  value={content.uiConfig?.primaryColor || '#0B3B78'}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      uiConfig: { ...(content.uiConfig || {}), primaryColor: e.target.value },
                    })
                  }
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">Accent / Button Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={content.uiConfig?.accentColor || '#F58B16'}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      uiConfig: { ...(content.uiConfig || {}), accentColor: e.target.value },
                    })
                  }
                  className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300"
                />
                <Input
                  className="flex-1"
                  value={content.uiConfig?.accentColor || '#F58B16'}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      uiConfig: { ...(content.uiConfig || {}), accentColor: e.target.value },
                    })
                  }
                />
              </div>
            </div>
            <Input
              label="Top Utility Announcement Bar Text"
              value={content.uiConfig?.topBannerText || ''}
              onChange={(e) =>
                setContent({
                  ...content,
                  uiConfig: { ...(content.uiConfig || {}), topBannerText: e.target.value },
                })
              }
            />
            <Input
              label="Hero Badge Text"
              value={content.uiConfig?.heroBadgeText || ''}
              onChange={(e) =>
                setContent({
                  ...content,
                  uiConfig: { ...(content.uiConfig || {}), heroBadgeText: e.target.value },
                })
              }
            />
            <Input
              label="Contact Page Headline"
              value={content.uiConfig?.contactHeadline || ''}
              onChange={(e) =>
                setContent({
                  ...content,
                  uiConfig: { ...(content.uiConfig || {}), contactHeadline: e.target.value },
                })
              }
            />
            <Input
              label="Contact Page Subtext"
              value={content.uiConfig?.contactSubtext || ''}
              onChange={(e) =>
                setContent({
                  ...content,
                  uiConfig: { ...(content.uiConfig || {}), contactSubtext: e.target.value },
                })
              }
            />
            <Input
              label="Campus Office Hours"
              value={content.uiConfig?.officeHours || ''}
              onChange={(e) =>
                setContent({
                  ...content,
                  uiConfig: { ...(content.uiConfig || {}), officeHours: e.target.value },
                })
              }
            />
            <Input
              label="Footer About Description"
              value={content.uiConfig?.footerAbout || ''}
              onChange={(e) =>
                setContent({
                  ...content,
                  uiConfig: { ...(content.uiConfig || {}), footerAbout: e.target.value },
                })
              }
            />
          </div>
        </Card>
      )}
    </div>
  );
}
