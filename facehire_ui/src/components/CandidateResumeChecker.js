// src/components/CandidateResumeChecker.js

import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { auth, firestore } from '../firebase';
import cloudinaryConfig from '../cloudinaryConfig';
import { extractPdfText } from '../utils/extractPdfText';
import atsKeywords from '../atsKeywords';

// Helper function to convert a string to Title Case.
function toTitleCase(str) {
  return str
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// System font stack for Apple-style
const systemFontStack =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif';

const styles = {
  container: {
    maxWidth: 800,
    margin: '40px auto',
    padding: '0 20px',
    backgroundColor: '#fff',
    fontFamily: systemFontStack,
    color: '#1d1d1f',
  },
  title: {
    fontSize: '28px',
    fontWeight: 600,
    marginBottom: '24px',
    textAlign: 'center',
  },
  tabContainer: {
    display: 'flex',
    justifyContent: 'center',
    gap: '16px',
    marginBottom: '32px',
  },
  tab: {
    padding: '8px 16px',
    fontSize: '16px',
    fontWeight: 500,
    backgroundColor: '#f5f5f7',
    border: '1px solid #d2d2d7',
    borderRadius: '8px',
    cursor: 'pointer',
    color: '#1d1d1f',
  },
  activeTab: {
    padding: '8px 16px',
    fontSize: '16px',
    fontWeight: 500,
    backgroundColor: '#0070f3',
    border: '1px solid #0070f3',
    borderRadius: '8px',
    cursor: 'pointer',
    color: '#fff',
  },
  contentContainer: {
    backgroundColor: '#f9f9f9',
    padding: '24px',
    borderRadius: '12px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.05)',
  },
  uploadSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    alignItems: 'flex-start',
  },
  fileInput: {
    display: 'none',
  },
  uploadLabel: {
    display: 'inline-block',
    padding: '12px 20px',
    backgroundColor: '#f5f5f7',
    border: '1px solid #d2d2d7',
    borderRadius: '8px',
    cursor: 'pointer',
    fontFamily: systemFontStack,
    fontSize: '16px',
    color: '#1d1d1f',
  },
  select: {
    width: '100%',
    maxWidth: '300px',
    padding: '12px 16px',
    fontSize: '16px',
    border: '1px solid #d2d2d7',
    borderRadius: '8px',
    backgroundColor: '#fff',
    fontFamily: systemFontStack,
    color: '#1d1d1f',
    outline: 'none',
  },
  primaryButton: {
    padding: '14px 20px',
    fontSize: '16px',
    fontWeight: 600,
    color: '#fff',
    backgroundColor: '#0070f3',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontFamily: systemFontStack,
    alignSelf: 'flex-start',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontFamily: systemFontStack,
  },
  th: {
    textAlign: 'left',
    padding: '12px',
    borderBottom: '2px solid #e1e1e4',
    fontSize: '16px',
    fontWeight: 500,
    color: '#3c3c4399',
  },
  td: {
    padding: '12px',
    borderBottom: '1px solid #e1e1e4',
    fontSize: '16px',
    color: '#1d1d1f',
  },
  actionButton: {
    padding: '8px 16px',
    fontSize: '14px',
    fontWeight: 500,
    color: '#0070f3',
    backgroundColor: 'transparent',
    border: '1px solid #0070f3',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: systemFontStack,
  },
  link: {
    color: '#0070f3',
    textDecoration: 'none',
    fontWeight: 500,
    fontFamily: systemFontStack,
  },
};

function CandidateResumeChecker() {
  // Tab state: "upload" or "review"
  const [activeTab, setActiveTab] = useState('upload');

  // File upload state.
  const [file, setFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const candidateUid = auth.currentUser ? auth.currentUser.uid : null;
  
  // State for listing uploaded resumes.
  const [uploadedResumes, setUploadedResumes] = useState([]);
  const [loadingResumes, setLoadingResumes] = useState(true);

  // Role selection
  const roleOptions = Object.keys(atsKeywords);
  const [appliedRole, setAppliedRole] = useState(roleOptions[0] || '');

  // Handle file selection.
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type !== 'application/pdf') {
        toast.error("Please select a valid PDF file.");
        return;
      }
      setFile(selectedFile);
    }
  };

  // Upload resume: Upload to Cloudinary, extract text, and store in Firestore.
  const handleUpload = async () => {
    if (!file) return toast.error("Please select a file to upload.");
    if (!candidateUid) return toast.error("User not logged in.");
    
    setProcessing(true);
    const url = `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/upload`;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', cloudinaryConfig.uploadPreset);

    try {
      const response = await fetch(url, { method: 'POST', body: formData });
      const data = await response.json();
      if (!data.secure_url) throw new Error("Upload failed.");

      let extractedText = "";
      try {
        extractedText = await extractPdfText(data.secure_url);
      } catch {
        throw new Error("Failed to extract text. Ensure the PDF is valid.");
      }

      const resumeDoc = {
        documentName: file.name,
        userId: candidateUid,
        appliedRole,
        uploadedAt: new Date(),
        cloudinaryUrl: data.secure_url,
        extractedText,
      };

      await firestore.collection("uploadedResumes").add(resumeDoc);
      toast.success("Resume processed and saved!");
      setFile(null);
    } catch (error) {
      toast.error(error.message || "Error processing resume.");
    }
    setProcessing(false);
  };

  // Fetch uploaded resumes.
  useEffect(() => {
    if (!candidateUid) return;
    const unsubscribe = firestore.collection("uploadedResumes")
      .where("userId", "==", candidateUid)
      .orderBy("uploadedAt", "desc")
      .onSnapshot(snapshot => {
        const resumes = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setUploadedResumes(resumes);
        setLoadingResumes(false);
      }, () => {
        toast.error("Error fetching resumes.");
        setLoadingResumes(false);
      });
    return () => unsubscribe();
  }, [candidateUid]);

  // Fetch grade data.
  const [gradeData, setGradeData] = useState({});
  useEffect(() => {
    if (!candidateUid) return;
    const unsubscribe = firestore.collection("resumeGrades")
      .where("userId", "==", candidateUid)
      .onSnapshot(snapshot => {
        const grades = {};
        snapshot.docs.forEach(doc => {
          grades[doc.id] = doc.data();
        });
        setGradeData(grades);
      }, () => toast.error("Error fetching grade data."));
    return () => unsubscribe();
  }, [candidateUid]);

  // Grade or regrade a resume.
  const gradeResume = async (resume) => {
    if (!resume.extractedText) return toast.error("No text available for grading.");
    const roleKeywords = atsKeywords[resume.appliedRole] || [];
    if (!roleKeywords.length) {
      return toast.error(`No keywords for role: ${toTitleCase(resume.appliedRole)}`);
    }
    const text = resume.extractedText.toLowerCase();
    let matchCount = 0;
    const criteriaMarks = {};
    roleKeywords.forEach(keyword => {
      const present = text.includes(keyword.toLowerCase());
      criteriaMarks[keyword] = present ? 1 : 0;
      if (present) matchCount++;
    });
    const finalScore = Math.round((matchCount / roleKeywords.length) * 10);
    const gradeDoc = {
      resumeId: resume.id,
      userId: candidateUid,
      appliedRole: resume.appliedRole,
      criteriaMarks,
      finalScore,
      gradedAt: new Date(),
    };
    try {
      await firestore.collection("resumeGrades").doc(resume.id).set(gradeDoc, { merge: true });
      toast.success(`Graded: ${finalScore}/10`);
    } catch {
      toast.error("Error updating grade.");
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Resume Checker</h2>
      <div style={styles.tabContainer}>
        <button
          style={activeTab === 'upload' ? styles.activeTab : styles.tab}
          onClick={() => setActiveTab('upload')}
        >
          Upload Resume
        </button>
        <button
          style={activeTab === 'review' ? styles.activeTab : styles.tab}
          onClick={() => setActiveTab('review')}
        >
          Review & Grade
        </button>
      </div>
      <div style={styles.contentContainer}>
        {activeTab === 'upload' ? (
          <div style={styles.uploadSection}>
            <label style={styles.uploadLabel}>
              {file ? file.name : "Choose PDF to Upload"}
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                style={styles.fileInput}
              />
            </label>
            <select
              value={appliedRole}
              onChange={e => setAppliedRole(e.target.value)}
              style={styles.select}
            >
              {roleOptions.map(roleOption => (
                <option key={roleOption} value={roleOption}>
                  {toTitleCase(roleOption)}
                </option>
              ))}
            </select>
            <button
              onClick={handleUpload}
              style={styles.primaryButton}
              disabled={processing}
            >
              {processing ? "Processing..." : "Upload Resume"}
            </button>
          </div>
        ) : (
          <div>
            {loadingResumes ? (
              <p>Loading resumes...</p>
            ) : uploadedResumes.length === 0 ? (
              <p>No resumes uploaded yet.</p>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Document Name</th>
                    <th style={styles.th}>Uploaded At</th>
                    <th style={styles.th}>Applied Role</th>
                    <th style={styles.th}>View</th>
                    <th style={styles.th}>Grade</th>
                    <th style={styles.th}>Regrade</th>
                  </tr>
                </thead>
                <tbody>
                  {uploadedResumes.map(resume => {
                    const gradeRecord = gradeData[resume.id];
                    return (
                      <tr key={resume.id}>
                        <td style={styles.td}>{resume.documentName}</td>
                        <td style={styles.td}>
                          {resume.uploadedAt?.toDate
                            ? resume.uploadedAt.toDate().toLocaleString()
                            : new Date(resume.uploadedAt).toLocaleString()}
                        </td>
                        <td style={styles.td}>{toTitleCase(resume.appliedRole)}</td>
                        <td style={styles.td}>
                          <a
                            href={resume.cloudinaryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={styles.link}
                          >
                            View
                          </a>
                        </td>
                        <td style={styles.td}>
                          {gradeRecord
                            ? `${gradeRecord.finalScore}/10`
                            : (
                              <button
                                onClick={() => gradeResume(resume)}
                                style={styles.actionButton}
                              >
                                Grade
                              </button>
                            )}
                        </td>
                        <td style={styles.td}>
                          <button
                            onClick={() => gradeResume(resume)}
                            style={styles.actionButton}
                          >
                            Regrade
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default CandidateResumeChecker;
