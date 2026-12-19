'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Award, Briefcase, CheckCircle2, Edit3, FolderGit2, GraduationCap, Plus, Save, Trash2, User } from 'lucide-react';
import {
  R2ResumeParseMeta,
  getSafeEducationLabel,
  getSafeExperienceTitle,
  getSafeProjectTitle,
  getSafeTechnologiesList,
} from '@/lib/r2/r2-engine';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ResumeExtractedEditorProps {
  resumeId: string | null;
  parseMeta: R2ResumeParseMeta | null;
  onUpdated: (nextMeta: R2ResumeParseMeta) => void;
}

export const ResumeExtractedEditor: React.FC<ResumeExtractedEditorProps> = ({
  resumeId,
  parseMeta,
  onUpdated,
}) => {
  const tRes = useTranslations('ResumeUI');
  const tCommon = useTranslations('Common');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactGithub, setContactGithub] = useState('');
  const [contactLinkedin, setContactLinkedin] = useState('');

  const [educationLines, setEducationLines] = useState<string[]>([]);
  const [experienceLines, setExperienceLines] = useState<string[]>([]);
  const [projectLines, setProjectLines] = useState<string[]>([]);
  const [certificationLines, setCertificationLines] = useState<string[]>([]);

  useEffect(() => {
    const c = parseMeta?.contact || {};
    setContactName(String(c.name || ''));
    setContactEmail(String(c.email || ''));
    setContactPhone(String(c.phone || ''));
    setContactGithub(String(c.github || ''));
    setContactLinkedin(String(c.linkedIn || ''));

    setEducationLines((parseMeta?.education || []).map((e) => getSafeEducationLabel(e)).filter(Boolean));
    setExperienceLines((parseMeta?.experience || []).map((e) => getSafeExperienceTitle(e)).filter(Boolean));
    setProjectLines(
      (parseMeta?.projects || [])
        .map((p) => {
          const info = getSafeProjectTitle(p);
          return info.description ? `${info.title}: ${info.description}` : info.title;
        })
        .filter(Boolean)
    );
    setCertificationLines((parseMeta?.certifications || []).map((x) => String(x)).filter(Boolean));
  }, [parseMeta]);

  if (!parseMeta) return null;

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    const nextMeta: R2ResumeParseMeta = {
      ...parseMeta,
      contact: {
        name: contactName.trim() || undefined,
        email: contactEmail.trim() || undefined,
        phone: contactPhone.trim() || undefined,
        github: contactGithub.trim() || undefined,
        linkedIn: contactLinkedin.trim() || undefined,
      },
      education: educationLines.filter((x) => x.trim()).map((deg) => ({ degree: deg.trim() })),
      experience: experienceLines.filter((x) => x.trim()).map((title) => ({ title: title.trim() })),
      projects: projectLines
        .filter((x) => x.trim())
        .map((line, i) => ({ title: `Project ${i + 1}`, description: line.trim() })),
      certifications: certificationLines.filter((x) => x.trim()),
    };

    try {
      if (resumeId) {
        const res = await fetch(`/api/r2/resume/${encodeURIComponent(resumeId)}/extracted`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contact: nextMeta.contact,
            education: nextMeta.education,
            experience: nextMeta.experience,
            projects: nextMeta.projects,
            certifications: nextMeta.certifications,
          }),
        });
        if (!res.ok) {
          setStatusMsg('Updated locally; could not sync corrections to backend.');
        } else {
          setStatusMsg('Saved extracted resume corrections securely.');
        }
      } else {
        setStatusMsg('Saved extracted resume corrections locally.');
      }
      onUpdated(nextMeta);
      setEditing(false);
    } catch {
      setStatusMsg('Updated locally; backend sync unavailable.');
      onUpdated(nextMeta);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const renderEditableList = (
    label: string,
    items: string[],
    setItems: React.Dispatch<React.SetStateAction<string[]>>,
    placeholder: string
  ) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">{label}</span>
        <button
          type="button"
          onClick={() => setItems((prev) => [...prev, ''])}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F46E5] hover:underline"
        >
          <Plus className="w-3 h-3" /> Add
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-[#475569]">None recorded yet.</p>
      ) : (
        items.map((val, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              type="text"
              value={val}
              placeholder={placeholder}
              onChange={(e) => {
                const copy = [...items];
                copy[idx] = e.target.value;
                setItems(copy);
              }}
              className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs text-[#1E293B]"
            />
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
              className="p-2 rounded-xl text-[#DC2626] hover:bg-red-50"
              aria-label={`Remove ${label} item`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="yellow">{tRes('area2Badge')}</Badge>
            {parseMeta.extractor && (
              <span className="text-[11px] font-semibold text-[#475569]">
                {tRes('extractorLabel', { name: parseMeta.extractor })}
              </span>
            )}
          </div>
          <h2 className="font-display text-xl font-bold uppercase text-[#1E293B] mt-1">
            {tRes('area2Heading')}
          </h2>
          <p className="text-xs text-[#475569]">
            {tRes('area2Sub')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>
                {tCommon('cancel')}
              </Button>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={saving}
                onClick={handleSave}
                className="bg-[#4F46E5] text-white"
              >
                <Save className="w-3.5 h-3.5 mr-1.5" />
                {saving ? tCommon('saving') : tRes('saveCorrections')}
              </Button>
            </>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Edit3 className="w-3.5 h-3.5 mr-1.5" /> {tRes('editExtractedInfo')}
            </Button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#16A34A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {statusMsg}
        </div>
      )}

      {editing ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">Full Name</label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">Email</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">Phone (Private)</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">GitHub</label>
              <input
                type="text"
                value={contactGithub}
                onChange={(e) => setContactGithub(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#475569] mb-1">LinkedIn</label>
              <input
                type="text"
                value={contactLinkedin}
                onChange={(e) => setContactLinkedin(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderEditableList('Education', educationLines, setEducationLines, 'e.g. B.Tech Computer Science, 2026')}
            {renderEditableList('Experience', experienceLines, setExperienceLines, 'e.g. Software Engineer Intern at Acme')}
            {renderEditableList('Projects', projectLines, setProjectLines, 'e.g. Portfolio API built with FastAPI & SQL')}
            {renderEditableList('Certifications', certificationLines, setCertificationLines, 'e.g. AWS Cloud Practitioner')}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* Personal */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-[#475569] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#4F46E5]" /> {tRes('personalInfoHeading')}
            </div>
            <div className="text-[#1E293B] space-y-0.5">
              <div className="font-bold">{contactName || tRes('nameNotDetected')}</div>
              {contactEmail && <div className="text-[11px] text-[#475569] truncate">{contactEmail}</div>}
              {contactPhone && <div className="text-[11px] text-[#475569]">{contactPhone}</div>}
              {contactGithub && <div className="text-[11px] text-[#4F46E5] truncate">{contactGithub}</div>}
            </div>
          </div>

          {/* Education */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-[#475569] flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#4F46E5]" /> {tRes('educationLabel')} ({educationLines.length})
            </div>
            <div className="text-[#1E293B] space-y-1">
              {educationLines.length > 0 ? (
                educationLines.slice(0, 3).map((lbl, idx) => (
                  <div key={idx} className="font-medium line-clamp-2">{lbl}</div>
                ))
              ) : (
                <span className="text-[#475569]">{tRes('noneDetectedYet')}</span>
              )}
            </div>
          </div>

          {/* Experience */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-[#475569] flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#4F46E5]" /> {tRes('experienceLabel')} ({experienceLines.length})
            </div>
            <div className="text-[#1E293B] space-y-1">
              {parseMeta.experience && parseMeta.experience.length > 0 ? (
                parseMeta.experience.slice(0, 3).map((exp, idx) => {
                  const title = getSafeExperienceTitle(exp);
                  const techs =
                    typeof exp === 'object' && exp
                      ? getSafeTechnologiesList(exp.technologies || exp.technologiesUsed)
                      : [];
                  return (
                    <div key={idx} className="space-y-0.5">
                      <div className="font-medium line-clamp-2">{title}</div>
                      {techs.length > 0 && (
                        <div className="text-[10px] text-[#475569]">{techs.slice(0, 3).join(', ')}</div>
                      )}
                    </div>
                  );
                })
              ) : (
                <span className="text-[#475569]">{tRes('noEntriesParsedYet')}</span>
              )}
            </div>
          </div>

          {/* Projects */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-[#475569] flex items-center gap-1.5">
              <FolderGit2 className="w-3.5 h-3.5 text-[#4F46E5]" /> {tRes('projectsLabel')} ({projectLines.length})
            </div>
            <div className="text-[#1E293B] space-y-1">
              {parseMeta.projects && parseMeta.projects.length > 0 ? (
                parseMeta.projects.slice(0, 3).map((proj, idx) => {
                  const info = getSafeProjectTitle(proj);
                  return (
                    <div key={idx} className="font-medium line-clamp-2">
                      {info.description || info.title}
                    </div>
                  );
                })
              ) : (
                <span className="text-[#475569]">{tRes('noProjectsDetectedYet')}</span>
              )}
            </div>
          </div>

          {/* Certifications */}
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[10px] text-[#475569] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#4F46E5]" /> {tRes('certificationsLabel')} ({certificationLines.length})
            </div>
            <div className="text-[#1E293B] space-y-1">
              {certificationLines.length > 0 ? (
                certificationLines.slice(0, 3).map((c, idx) => (
                  <div key={idx} className="font-medium line-clamp-2">{c}</div>
                ))
              ) : (
                <span className="text-[#475569]">{tRes('noneDetectedYet')}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
