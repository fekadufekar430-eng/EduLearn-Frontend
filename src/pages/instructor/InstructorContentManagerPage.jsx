import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  FileText,
  Trash2,
  BookOpen,
  Code2,
  ClipboardList,
  FolderOpen,
  Loader2,
  AlertCircle,
  ExternalLink,
  Edit3,
  HelpCircle,
  Check,
  UploadCloud,
  Terminal,
  EyeOff,
  Send,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatMinutes } from '../../utils/formatters';
import { Button, Badge, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const QUESTION_TYPE_LABELS = {
  single_choice: 'Single Choice',
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  short_answer: 'Short Answer',
};

function formatStatusLabel(status = 'draft') {
  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function createInitialQuestionForm() {
  return {
    question_text: '',
    question_type: 'single_choice',
    points: '1',
    explanation: '',
    trueFalseCorrect: 'true',
    options: [
      { option_text: '', is_correct: true },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
    ],
  };
}

export default function InstructorContentManagerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('modules');
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState(searchParams.get('courseId') || '');
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Reusable delete confirmation state: { title, message, onConfirm }
  const [confirmState, setConfirmState] = useState(null);

  // Modules & Lessons state
  const [modules, setModules] = useState([]);
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newLesson, setNewLesson] = useState({
    title: '',
    content_type: 'text',
    estimated_minutes: '15',
    is_preview: false,
  });

  // Edit Lesson Modal state
  const [editingLesson, setEditingLesson] = useState(null);
  const [loadingLessonEdit, setLoadingLessonEdit] = useState(false);

  // Exercises state
  const [exercises, setExercises] = useState([]);
  const [newExercise, setNewExercise] = useState({
    lesson_id: '',
    title: '',
    instructions: '',
    passing_score: '60',
  });

  // Quizzes & Question Builder state
  const [quizzes, setQuizzes] = useState([]);
  const [newQuiz, setNewQuiz] = useState({
    title: '',
    passing_percentage: '70',
    time_limit_minutes: '20',
    is_final_assessment: false,
  });
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [loadingQuizDetail, setLoadingQuizDetail] = useState(false);
  const [questionForm, setQuestionForm] = useState(createInitialQuestionForm);

  // Materials & Code Examples state
  const [selectedLessonIdForAssets, setSelectedLessonIdForAssets] = useState('');
  const [lessonAssets, setLessonAssets] = useState({ materials: [], examples: [] });
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [materialLinkForm, setMaterialLinkForm] = useState({
    title: '',
    file_url: '',
    material_type: 'link',
  });
  const [materialFileTitle, setMaterialFileTitle] = useState('');
  const [materialFile, setMaterialFile] = useState(null);
  const [exampleForm, setExampleForm] = useState({
    title: '',
    description: '',
    html_code: '',
    css_code: '',
    js_code: '',
  });

  // 1. Load courses
  useEffect(() => {
    let active = true;
    api
      .get('/courses/mine', { params: { limit: 100 } })
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
        setCourses(items);

        const paramId = searchParams.get('courseId');
        const matched = items.find((c) => String(c.course_id) === String(paramId));
        if (matched) {
          setSelectedCourseId(String(matched.course_id));
        } else if (items.length > 0) {
          setSelectedCourseId(String(items[0].course_id));
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(extractApiError(err, 'Failed to load courses.'));
      })
      .finally(() => {
        if (active) setLoadingCourses(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  // 2. Load curriculum for selected course
  const loadCourseContent = useCallback(async (courseId) => {
    if (!courseId) return;
    setLoadingContent(true);
    setLoadError('');
    try {
      const [detailRes, modRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/courses/${courseId}/modules`),
      ]);

      const detail = detailRes.data?.data || {};
      const modList = Array.isArray(modRes.data?.data) ? modRes.data.data : [];

      const modulesWithLessons = await Promise.all(
        modList.map(async (mod) => {
          try {
            const lRes = await api.get(`/modules/${mod.module_id}/lessons`);
            const lList = Array.isArray(lRes.data?.data) ? lRes.data.data : [];
            return { ...mod, lessons: lList };
          } catch {
            return { ...mod, lessons: [] };
          }
        })
      );

      setModules(modulesWithLessons);
      setSelectedModuleId((prev) =>
        modulesWithLessons.some((m) => m.module_id === prev)
          ? prev
          : modulesWithLessons[0]?.module_id || null
      );

      const allLessonsList = modulesWithLessons.flatMap((m) =>
        (m.lessons || []).map((l) => ({ ...l, moduleTitle: m.title }))
      );

      if (allLessonsList.length > 0) {
        setNewExercise((prev) => ({
          ...prev,
          lesson_id: allLessonsList.some((l) => String(l.lesson_id) === String(prev.lesson_id))
            ? prev.lesson_id
            : String(allLessonsList[0].lesson_id),
        }));
        setSelectedLessonIdForAssets((prev) =>
          allLessonsList.some((l) => String(l.lesson_id) === String(prev))
            ? prev
            : String(allLessonsList[0].lesson_id)
        );
      } else {
        setSelectedLessonIdForAssets('');
        setLessonAssets({ materials: [], examples: [] });
      }

      const exBatches = await Promise.all(
        allLessonsList.map(async (lesson) => {
          try {
            const exRes = await api.get(`/exercises/lessons/${lesson.lesson_id}`);
            const list = Array.isArray(exRes.data?.data) ? exRes.data.data : [];
            return list.map((ex) => ({ ...ex, lesson_title: lesson.title }));
          } catch {
            return [];
          }
        })
      );
      setExercises(exBatches.flat());
      setQuizzes(Array.isArray(detail.quizzes) ? detail.quizzes : []);
    } catch (err) {
      setLoadError(extractApiError(err, 'Failed to load course content.'));
    } finally {
      setLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      setActiveQuiz(null);
      loadCourseContent(selectedCourseId);
    }
  }, [selectedCourseId, loadCourseContent]);

  // 3. Load materials & examples for selected lesson
  const loadLessonAssets = useCallback(
    async (lessonId) => {
      if (!lessonId) {
        setLessonAssets({ materials: [], examples: [] });
        return;
      }
      setLoadingAssets(true);
      try {
        const res = await api.get(`/lessons/${lessonId}`);
        const data = res.data?.data || {};
        setLessonAssets({
          materials: Array.isArray(data.materials) ? data.materials : [],
          examples: Array.isArray(data.examples) ? data.examples : [],
        });
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load lesson materials and examples.'));
      } finally {
        setLoadingAssets(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (selectedLessonIdForAssets && activeTab === 'materials') {
      loadLessonAssets(selectedLessonIdForAssets);
    }
  }, [selectedLessonIdForAssets, activeTab, loadLessonAssets]);

  const handleSelectCourse = (courseId) => {
    setSelectedCourseId(courseId);
    setSearchParams(courseId ? { courseId } : {});
  };

  const allLessons = useMemo(
    () => modules.flatMap((m) => (m.lessons || []).map((l) => ({ ...l, moduleTitle: m.title }))),
    [modules]
  );

  const selectedModule = modules.find((m) => m.module_id === selectedModuleId) || modules[0] || null;

  const tabs = [
    { id: 'modules', label: 'Modules & Lessons', icon: BookOpen, count: modules.length },
    { id: 'exercises', label: 'Exercises', icon: Code2, count: exercises.length },
    { id: 'quizzes', label: 'Quizzes & Questions', icon: ClipboardList, count: quizzes.length },
    { id: 'materials', label: 'Materials & Examples', icon: FolderOpen, count: null },
  ];

  // --- MODULE ACTIONS ---
  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!selectedCourseId || newModuleTitle.trim().length < 2) return;
    setBusy(true);
    try {
      const res = await api.post('/modules', {
        course_id: Number(selectedCourseId),
        title: newModuleTitle.trim(),
        position: modules.length + 1,
        status: 'published',
      });
      setNewModuleTitle('');
      toast.success('Module added.');
      if (res.data?.data?.module_id) setSelectedModuleId(res.data.data.module_id);
      await loadCourseContent(selectedCourseId);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create module.'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleModuleStatus = async (mod) => {
    const nextStatus = mod.status === 'published' ? 'draft' : 'published';
    setBusy(true);
    try {
      await api.patch(`/modules/${mod.module_id}`, { status: nextStatus });
      toast.success(
        nextStatus === 'published'
          ? `"${mod.title}" published.`
          : `"${mod.title}" unpublished (moved to draft).`
      );
      await loadCourseContent(selectedCourseId);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update module status.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteModule = (mod) => {
    setConfirmState({
      title: 'Delete module?',
      message: `"${mod.title}" and all lessons inside it will be permanently removed.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/modules/${mod.module_id}`);
          toast.success('Module deleted.');
          setConfirmState(null);
          await loadCourseContent(selectedCourseId);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete module.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  // --- LESSON ACTIONS ---
  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!selectedModule || newLesson.title.trim().length < 2) return;
    setBusy(true);
    try {
      await api.post('/lessons', {
        module_id: selectedModule.module_id,
        title: newLesson.title.trim(),
        content_type: newLesson.content_type,
        estimated_minutes: Math.max(1, Number(newLesson.estimated_minutes) || 15),
        position: (selectedModule.lessons?.length || 0) + 1,
        is_preview: Boolean(newLesson.is_preview),
        status: 'published',
      });
      setNewLesson({ title: '', content_type: 'text', estimated_minutes: '15', is_preview: false });
      toast.success('Lesson added.');
      await loadCourseContent(selectedCourseId);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create lesson.'));
    } finally {
      setBusy(false);
    }
  };

  const openLessonEditor = async (lesson) => {
    setLoadingLessonEdit(true);
    try {
      const res = await api.get(`/lessons/${lesson.lesson_id}`);
      const full = res.data?.data || lesson;
      setEditingLesson({
        lesson_id: full.lesson_id,
        title: full.title || '',
        content_type: full.content_type || 'text',
        content_html: full.content_html || '',
        video_url: full.video_url || '',
        estimated_minutes: String(full.estimated_minutes || 15),
        is_preview: Boolean(full.is_preview),
        status: full.status || 'published',
      });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load lesson details.'));
    } finally {
      setLoadingLessonEdit(false);
    }
  };

  const handleSaveLessonEdit = async (e) => {
    e.preventDefault();
    if (!editingLesson) return;
    setBusy(true);
    try {
      const payload = {
        title: editingLesson.title.trim(),
        content_type: editingLesson.content_type,
        content_html: editingLesson.content_html || null,
        video_url: editingLesson.video_url.trim() || null,
        estimated_minutes: Math.max(1, Number(editingLesson.estimated_minutes) || 15),
        is_preview: Boolean(editingLesson.is_preview),
        status: editingLesson.status,
      };
      await api.patch(`/lessons/${editingLesson.lesson_id}`, payload);
      setEditingLesson(null);
      toast.success('Lesson saved.');
      await loadCourseContent(selectedCourseId);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update lesson.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteLesson = (lesson) => {
    setConfirmState({
      title: 'Delete lesson?',
      message: `"${lesson.title}" will be permanently removed from this module.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/lessons/${lesson.lesson_id}`);
          toast.success('Lesson deleted.');
          setConfirmState(null);
          await loadCourseContent(selectedCourseId);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete lesson.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  // --- EXERCISE ACTIONS ---
  const handleAddExercise = async (e) => {
    e.preventDefault();
    if (
      !newExercise.lesson_id ||
      newExercise.title.trim().length < 2 ||
      !newExercise.instructions.trim()
    ) {
      toast.error('Select a lesson and provide both a title and instructions.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/exercises', {
        lesson_id: Number(newExercise.lesson_id),
        title: newExercise.title.trim(),
        instructions: newExercise.instructions.trim(),
        max_score: 100,
        passing_score: Number(newExercise.passing_score) || 60,
      });
      setNewExercise((prev) => ({ ...prev, title: '', instructions: '' }));
      toast.success('Draft exercise created. Open it to add test cases and publish.');
      await loadCourseContent(selectedCourseId);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create exercise.'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleExerciseStatus = async (ex) => {
    const nextStatus = ex.status === 'published' ? 'draft' : 'published';
    setBusy(true);
    try {
      await api.patch(`/exercises/${ex.exercise_id}`, { status: nextStatus });
      toast.success(
        nextStatus === 'published'
          ? `"${ex.title}" published.`
          : `"${ex.title}" moved to draft.`
      );
      await loadCourseContent(selectedCourseId);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update exercise status.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteExercise = (ex) => {
    setConfirmState({
      title: 'Delete exercise?',
      message: `"${ex.title}" and its test cases will be permanently removed.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/exercises/${ex.exercise_id}`);
          toast.success('Exercise deleted.');
          setConfirmState(null);
          await loadCourseContent(selectedCourseId);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete exercise.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  // --- QUIZ & QUESTION BUILDER ACTIONS ---
  const loadQuizDetail = async (quizId) => {
    setLoadingQuizDetail(true);
    try {
      const res = await api.get(`/quizzes/${quizId}/manage`);
      const full = res.data?.data || null;
      setActiveQuiz(full);
      if (full) {
        setQuizzes((prev) =>
          prev.map((q) =>
            q.quiz_id === full.quiz_id
              ? { ...q, status: full.status, question_count: full.questions?.length ?? 0 }
              : q
          )
        );
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load quiz details.'));
    } finally {
      setLoadingQuizDetail(false);
    }
  };

  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (!selectedCourseId || newQuiz.title.trim().length < 2) return;
    setBusy(true);
    try {
      const payload = {
        course_id: Number(selectedCourseId),
        title: newQuiz.title.trim(),
        passing_percentage: Number(newQuiz.passing_percentage) || 70,
        is_final_assessment: Boolean(newQuiz.is_final_assessment),
      };
      if (Number(newQuiz.time_limit_minutes) >= 1) {
        payload.time_limit_minutes = Math.round(Number(newQuiz.time_limit_minutes));
      }
      const res = await api.post('/quizzes', payload);
      const created = res.data?.data;
      setNewQuiz({
        title: '',
        passing_percentage: '70',
        time_limit_minutes: '20',
        is_final_assessment: false,
      });
      toast.success('Quiz created as draft. Add questions below before publishing.');
      await loadCourseContent(selectedCourseId);
      if (created?.quiz_id) {
        await loadQuizDetail(created.quiz_id);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create quiz.'));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleQuizStatus = async (qz) => {
    const nextStatus = qz.status === 'published' ? 'draft' : 'published';
    setBusy(true);
    try {
      await api.patch(`/quizzes/${qz.quiz_id}`, { status: nextStatus });
      toast.success(
        nextStatus === 'published'
          ? `"${qz.title}" published.`
          : `"${qz.title}" moved to draft.`
      );
      await loadCourseContent(selectedCourseId);
      if (activeQuiz?.quiz_id === qz.quiz_id) {
        await loadQuizDetail(qz.quiz_id);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update quiz status.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteQuiz = (qz) => {
    setConfirmState({
      title: 'Delete quiz?',
      message: `"${qz.title}" and all its questions will be permanently removed.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/quizzes/${qz.quiz_id}`);
          if (activeQuiz?.quiz_id === qz.quiz_id) setActiveQuiz(null);
          toast.success('Quiz deleted.');
          setConfirmState(null);
          await loadCourseContent(selectedCourseId);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete quiz.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!activeQuiz || !questionForm.question_text.trim()) return;

    const payload = {
      question_text: questionForm.question_text.trim(),
      question_type: questionForm.question_type,
      points: Number(questionForm.points) || 1,
    };
    if (questionForm.explanation.trim()) {
      payload.explanation = questionForm.explanation.trim();
    }

    if (questionForm.question_type === 'true_false') {
      payload.options = [
        { option_text: 'True', is_correct: questionForm.trueFalseCorrect === 'true' },
        { option_text: 'False', is_correct: questionForm.trueFalseCorrect === 'false' },
      ];
    } else if (
      questionForm.question_type === 'single_choice' ||
      questionForm.question_type === 'multiple_choice'
    ) {
      const cleaned = questionForm.options
        .map((o) => ({ option_text: o.option_text.trim(), is_correct: Boolean(o.is_correct) }))
        .filter((o) => o.option_text.length > 0);
      if (cleaned.length < 2) {
        toast.error('Provide at least 2 answer choices.');
        return;
      }
      const correctCount = cleaned.filter((o) => o.is_correct).length;
      if (questionForm.question_type === 'single_choice' && correctCount !== 1) {
        toast.error('Select exactly one correct choice.');
        return;
      }
      if (questionForm.question_type === 'multiple_choice' && correctCount < 1) {
        toast.error('Select at least one correct choice.');
        return;
      }
      payload.options = cleaned;
    }

    setBusy(true);
    try {
      await api.post(`/quizzes/${activeQuiz.quiz_id}/questions`, payload);
      setQuestionForm(createInitialQuestionForm());
      toast.success('Question added.');
      await loadQuizDetail(activeQuiz.quiz_id);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add question.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteQuestion = (questionId) => {
    if (!activeQuiz) return;
    setConfirmState({
      title: 'Delete question?',
      message: 'This question will be removed from the quiz.',
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/quizzes/questions/${questionId}`);
          toast.success('Question deleted.');
          setConfirmState(null);
          await loadQuizDetail(activeQuiz.quiz_id);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete question.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  // --- MATERIALS & CODE EXAMPLES ACTIONS ---
  const handleAddMaterialLink = async (e) => {
    e.preventDefault();
    if (!selectedLessonIdForAssets || !materialLinkForm.title.trim() || !materialLinkForm.file_url.trim()) {
      return;
    }
    setBusy(true);
    try {
      await api.post(`/lessons/${selectedLessonIdForAssets}/materials`, {
        title: materialLinkForm.title.trim(),
        file_url: materialLinkForm.file_url.trim(),
        material_type: materialLinkForm.material_type,
      });
      setMaterialLinkForm({ title: '', file_url: '', material_type: 'link' });
      toast.success('Resource link added.');
      await loadLessonAssets(selectedLessonIdForAssets);
    } catch (err) {
      toast.error(
        extractApiError(err, 'Failed to add link. Ensure the URL starts with https://')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleUploadMaterialFile = async (e) => {
    e.preventDefault();
    if (!selectedLessonIdForAssets || !materialFile) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', materialFile);
      if (materialFileTitle.trim()) fd.append('title', materialFileTitle.trim());
      await api.post(`/uploads/lessons/${selectedLessonIdForAssets}/materials`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMaterialFile(null);
      setMaterialFileTitle('');
      toast.success('Material file uploaded.');
      await loadLessonAssets(selectedLessonIdForAssets);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload lesson material.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteMaterial = (mat) => {
    if (!selectedLessonIdForAssets) return;
    setConfirmState({
      title: 'Delete material?',
      message: `"${mat.title}" will be removed from this lesson.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/lessons/${selectedLessonIdForAssets}/materials/${mat.material_id}`);
          toast.success('Material deleted.');
          setConfirmState(null);
          await loadLessonAssets(selectedLessonIdForAssets);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete material.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  const handleAddCodeExample = async (e) => {
    e.preventDefault();
    if (!selectedLessonIdForAssets || !exampleForm.title.trim()) return;
    if (!exampleForm.html_code.trim() && !exampleForm.css_code.trim() && !exampleForm.js_code.trim()) {
      toast.error('Provide HTML, CSS, or JavaScript code for the example.');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/lessons/${selectedLessonIdForAssets}/examples`, {
        title: exampleForm.title.trim(),
        description: exampleForm.description.trim() || null,
        html_code: exampleForm.html_code || null,
        css_code: exampleForm.css_code || null,
        js_code: exampleForm.js_code || null,
        is_runnable: true,
      });
      setExampleForm({
        title: '',
        description: '',
        html_code: '',
        css_code: '',
        js_code: '',
      });
      toast.success('Interactive code example added.');
      await loadLessonAssets(selectedLessonIdForAssets);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add code example.'));
    } finally {
      setBusy(false);
    }
  };

  const requestDeleteCodeExample = (ex) => {
    if (!selectedLessonIdForAssets) return;
    setConfirmState({
      title: 'Delete code example?',
      message: `"${ex.title}" will be removed from this lesson.`,
      onConfirm: async () => {
        setBusy(true);
        try {
          await api.delete(`/lessons/${selectedLessonIdForAssets}/examples/${ex.example_id}`);
          toast.success('Code example deleted.');
          setConfirmState(null);
          await loadLessonAssets(selectedLessonIdForAssets);
        } catch (err) {
          toast.error(extractApiError(err, 'Failed to delete code example.'));
        } finally {
          setBusy(false);
        }
      },
    });
  };

  if (loadingCourses) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center text-xs text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
        <span>Loading courses...</span>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Content Manager"
          description="Structure modules, lessons, exercises, quizzes, and study materials."
        />
        <EmptyState
          icon={BookOpen}
          title="No courses available"
          description="Create a course first before adding modules, lessons, exercises, and quizzes."
          action={
            <Link to="/instructor/courses/new">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> Create Course
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content Manager"
        description="Structure modules, lessons, coding exercises, quizzes, and interactive resources."
        actions={
          <div className="flex items-center gap-2">
            <label
              htmlFor="cm-course-select"
              className="hidden text-xs font-medium text-slate-500 sm:inline"
            >
              Course:
            </label>
            <select
              id="cm-course-select"
              value={selectedCourseId}
              onChange={(e) => handleSelectCourse(e.target.value)}
              className="max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-brand-600"
            >
              {courses.map((c) => (
                <option key={c.course_id} value={String(c.course_id)}>
                  {c.title} ({formatStatusLabel(c.status)})
                </option>
              ))}
            </select>
          </div>
        }
      />

      {loadError && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'bg-brand-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loadingContent ? (
        <div className="flex items-center justify-center py-14 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
          <span>Loading curriculum...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: MODULES & LESSONS */}
          {activeTab === 'modules' && (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Modules List */}
              <section className="flex flex-col justify-between space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Modules ({modules.length})
                    </h2>
                  </div>

                  {modules.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center text-xs text-slate-500">
                      No modules yet. Add your first module below.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {modules.map((mod) => {
                        const isSelected = selectedModule?.module_id === mod.module_id;
                        const isPublished = mod.status === 'published';
                        const lessonCount = (mod.lessons || []).length;

                        return (
                          <div
                            key={mod.module_id}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                              isSelected
                                ? 'border-blue-200 bg-blue-50/70'
                                : 'border-slate-200/70 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedModuleId(mod.module_id)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <p
                                  className={`truncate text-xs font-semibold ${
                                    isSelected ? 'text-brand-700' : 'text-slate-900'
                                  }`}
                                >
                                  {mod.title}
                                </p>
                              </div>
                              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                                <span>
                                  {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
                                </span>
                                <span>·</span>
                                <span
                                  className={
                                    isPublished ? 'font-medium text-emerald-600' : 'text-slate-400'
                                  }
                                >
                                  {isPublished ? 'Published' : 'Draft'}
                                </span>
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleToggleModuleStatus(mod)}
                                title={isPublished ? 'Move to draft' : 'Publish module'}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900 cursor-pointer"
                              >
                                {isPublished ? (
                                  <>
                                    <EyeOff className="h-3 w-3 text-slate-400" />
                                    <span>Unpublish</span>
                                  </>
                                ) : (
                                  <>
                                    <Send className="h-3 w-3 text-brand-600" />
                                    <span>Publish</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => requestDeleteModule(mod)}
                                title="Delete module"
                                aria-label="Delete module"
                                className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAddModule}
                  className="flex gap-2 border-t border-slate-100 pt-3.5"
                >
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newModuleTitle}
                    onChange={(e) => setNewModuleTitle(e.target.value)}
                    placeholder="New module title..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs outline-none focus:border-brand-600 focus:bg-white"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </form>
              </section>

              {/* Selected Module Lessons */}
              <section className="space-y-5 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
                {!selectedModule ? (
                  <EmptyState
                    icon={BookOpen}
                    title="Select a module"
                    description="Choose a module on the left or create a new one to manage its lessons."
                  />
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-600">
                          Selected Module
                        </span>
                        <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                          {selectedModule.title}
                        </h2>
                      </div>
                      <StatusBadge status={selectedModule.status} />
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold text-slate-700">
                        Lessons ({(selectedModule.lessons || []).length})
                      </h3>
                      {(selectedModule.lessons || []).length === 0 ? (
                        <p className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-6 text-center text-xs text-slate-500">
                          No lessons in this module yet. Add one below.
                        </p>
                      ) : (
                        <ul className="mt-2 divide-y divide-slate-100">
                          {selectedModule.lessons.map((lesson, idx) => (
                            <li
                              key={lesson.lesson_id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-slate-900">
                                    {idx + 1}. {lesson.title}
                                  </span>
                                  {Boolean(lesson.is_preview) && (
                                    <Badge color="blue">Free Preview</Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] capitalize text-slate-400">
                                  {lesson.content_type} · {formatMinutes(lesson.estimated_minutes)}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                <StatusBadge status={lesson.status} />
                                <button
                                  type="button"
                                  disabled={loadingLessonEdit}
                                  onClick={() => openLessonEditor(lesson)}
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                                >
                                  <Edit3 className="h-3 w-3" /> Edit
                                </button>
                                <Link
                                  to={`/learn/${selectedCourseId}/lesson/${lesson.lesson_id}`}
                                  title="Preview lesson"
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-brand-600"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => requestDeleteLesson(lesson)}
                                  aria-label="Delete lesson"
                                  className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Add New Lesson Form */}
                    <form
                      onSubmit={handleAddLesson}
                      className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
                    >
                      <p className="text-xs font-semibold text-slate-800">Add New Lesson</p>
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-medium text-slate-600">
                            Lesson Title
                          </label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            value={newLesson.title}
                            onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })}
                            placeholder="e.g. Variables & Data Types"
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-600">
                            Format
                          </label>
                          <select
                            value={newLesson.content_type}
                            onChange={(e) =>
                              setNewLesson({ ...newLesson, content_type: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                          >
                            <option value="text">Text</option>
                            <option value="video">Video</option>
                            <option value="interactive">Interactive</option>
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-600">
                            Duration (min)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={newLesson.estimated_minutes}
                            onChange={(e) =>
                              setNewLesson({ ...newLesson, estimated_minutes: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newLesson.is_preview}
                            onChange={(e) =>
                              setNewLesson({ ...newLesson, is_preview: e.target.checked })
                            }
                            className="h-3.5 w-3.5 accent-brand-600"
                          />
                          Free preview lesson (visible before enrollment)
                        </label>
                        <Button type="submit" size="sm" disabled={busy}>
                          <Plus className="h-3.5 w-3.5" /> Add Lesson
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: EXERCISES */}
          {activeTab === 'exercises' && (
            <div className="space-y-5">
              {allLessons.length === 0 ? (
                <EmptyState
                  icon={Code2}
                  title="Add a lesson first"
                  description="Coding exercises attach to individual lessons. Add at least one module and lesson in the first tab."
                />
              ) : (
                <form
                  onSubmit={handleAddExercise}
                  className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5"
                >
                  <p className="text-sm font-semibold text-slate-900">Create Coding Exercise</p>
                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600">
                        Target Lesson
                      </label>
                      <select
                        value={newExercise.lesson_id}
                        onChange={(e) =>
                          setNewExercise({ ...newExercise, lesson_id: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                      >
                        {allLessons.map((l) => (
                          <option key={l.lesson_id} value={String(l.lesson_id)}>
                            {l.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] font-medium text-slate-600">
                        Exercise Title
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={newExercise.title}
                        onChange={(e) => setNewExercise({ ...newExercise, title: e.target.value })}
                        placeholder="e.g. Reverse a String Function"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-medium text-slate-600">
                        Passing Score (0–100)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={newExercise.passing_score}
                        onChange={(e) =>
                          setNewExercise({ ...newExercise, passing_score: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600">
                      Instructions
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={newExercise.instructions}
                      onChange={(e) =>
                        setNewExercise({ ...newExercise, instructions: e.target.value })
                      }
                      placeholder="Write clear instructions and expected behavior..."
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-brand-600"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={busy}>
                      <Plus className="h-3.5 w-3.5" /> Create Draft Exercise
                    </Button>
                  </div>
                </form>
              )}

              {exercises.length === 0 ? (
                <EmptyState
                  icon={Code2}
                  title="No exercises yet"
                  description="Create hands-on coding exercises for learners to practice and validate their skills."
                />
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white">
                  {exercises.map((ex) => {
                    const isPublished = ex.status === 'published';
                    return (
                      <div
                        key={ex.exercise_id}
                        className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-slate-900">{ex.title}</h3>
                            <StatusBadge status={ex.status} />
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Lesson: {ex.lesson_title} · Pass: {Number(ex.passing_score)}/
                            {Number(ex.max_score)} pts
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={`/exercise/${ex.exercise_id}`}>
                            <Button variant="secondary" size="sm">
                              Test Cases <ExternalLink className="h-3 w-3" />
                            </Button>
                          </Link>
                          <Button
                            variant={isPublished ? 'secondary' : 'primary'}
                            size="sm"
                            disabled={busy}
                            onClick={() => handleToggleExerciseStatus(ex)}
                          >
                            {isPublished ? 'Unpublish' : 'Publish'}
                          </Button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => requestDeleteExercise(ex)}
                            aria-label="Delete exercise"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: QUIZZES & QUESTION BUILDER */}
          {activeTab === 'quizzes' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddQuiz}
                className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5"
              >
                <p className="text-sm font-semibold text-slate-900">Create Quiz or Final Exam</p>
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-medium text-slate-600">
                      Quiz Title
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={newQuiz.title}
                      onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })}
                      placeholder="e.g. Module 1 Knowledge Check"
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600">
                      Passing Score (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newQuiz.passing_percentage}
                      onChange={(e) =>
                        setNewQuiz({ ...newQuiz, passing_percentage: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600">
                      Time Limit (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={600}
                      value={newQuiz.time_limit_minutes}
                      onChange={(e) =>
                        setNewQuiz({ ...newQuiz, time_limit_minutes: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newQuiz.is_final_assessment}
                      onChange={(e) =>
                        setNewQuiz({ ...newQuiz, is_final_assessment: e.target.checked })
                      }
                      className="h-3.5 w-3.5 accent-brand-600"
                    />
                    Final assessment (required for course completion certificate)
                  </label>
                  <Button type="submit" size="sm" disabled={busy}>
                    <Plus className="h-3.5 w-3.5" /> Create Quiz
                  </Button>
                </div>
              </form>

              {quizzes.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No quizzes yet"
                  description="Create quizzes or a final exam to evaluate learner mastery."
                />
              ) : (
                <div className="space-y-2.5">
                  {quizzes.map((qz) => {
                    const selected = activeQuiz?.quiz_id === qz.quiz_id;
                    const isPublished = qz.status === 'published';
                    return (
                      <div
                        key={qz.quiz_id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs transition ${
                          selected
                            ? 'border-brand-600 bg-blue-50/40'
                            : 'border-slate-200/80 bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">{qz.title}</p>
                            <StatusBadge status={qz.status} />
                            {Boolean(qz.is_final_assessment) && (
                              <Badge color="blue">Final Exam</Badge>
                            )}
                          </div>
                          <p className="mt-1 text-slate-500">
                            {Number(qz.question_count ?? 0)} question(s) · Pass:{' '}
                            {Number(qz.passing_percentage || 60)}%
                            {qz.time_limit_minutes ? ` · ${qz.time_limit_minutes} min` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant={selected ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={() => loadQuizDetail(qz.quiz_id)}
                          >
                            <HelpCircle className="h-3.5 w-3.5" /> Questions
                          </Button>
                          <Link to={`/quiz/${qz.quiz_id}`}>
                            <Button variant="secondary" size="sm">
                              Preview <ExternalLink className="h-3 w-3" />
                            </Button>
                          </Link>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleToggleQuizStatus(qz)}
                          >
                            {isPublished ? 'Unpublish' : 'Publish'}
                          </Button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => requestDeleteQuiz(qz)}
                            aria-label="Delete quiz"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {loadingQuizDetail && (
                <div className="flex items-center justify-center py-6 text-xs text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
                  <span>Loading questions...</span>
                </div>
              )}

              {!loadingQuizDetail && activeQuiz && (
                <div className="space-y-4 rounded-xl border border-blue-200 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-600">
                        Question Builder
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">{activeQuiz.title}</h3>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setActiveQuiz(null)}>
                      Close
                    </Button>
                  </div>

                  <form
                    onSubmit={handleAddQuestion}
                    className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
                  >
                    <div className="grid gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-9">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Question Type
                        </label>
                        <select
                          value={questionForm.question_type}
                          onChange={(e) => {
                            const next = e.target.value;
                            setQuestionForm((prev) => ({
                              ...prev,
                              question_type: next,
                              options:
                                next === 'single_choice'
                                  ? prev.options.map((o, i) => ({ ...o, is_correct: i === 0 }))
                                  : prev.options,
                            }));
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium outline-none focus:border-brand-600"
                        >
                          <option value="single_choice">Single Correct Answer</option>
                          <option value="multiple_choice">Multiple Correct Answers</option>
                          <option value="true_false">True / False</option>
                          <option value="short_answer">Short Answer (Written)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-slate-600">
                          Points
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          value={questionForm.points}
                          onChange={(e) =>
                            setQuestionForm({ ...questionForm, points: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">
                        Question Prompt
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={questionForm.question_text}
                        onChange={(e) =>
                          setQuestionForm({ ...questionForm, question_text: e.target.value })
                        }
                        placeholder="Enter the question..."
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-brand-600"
                      />
                    </div>

                    {(questionForm.question_type === 'single_choice' ||
                      questionForm.question_type === 'multiple_choice') && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-slate-600">
                            Answer Choices (mark the correct answer)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuestionForm((prev) => ({
                                ...prev,
                                options: [
                                  ...prev.options,
                                  { option_text: '', is_correct: false },
                                ],
                              }))
                            }
                            className="text-[11px] font-medium text-brand-600 hover:underline cursor-pointer"
                          >
                            + Add Choice
                          </button>
                        </div>
                        {questionForm.options.map((opt, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type={
                                questionForm.question_type === 'single_choice'
                                  ? 'radio'
                                  : 'checkbox'
                              }
                              name="instCorrectOpt"
                              checked={opt.is_correct}
                              onChange={() =>
                                setQuestionForm((prev) => ({
                                  ...prev,
                                  options: prev.options.map((o, i) =>
                                    prev.question_type === 'single_choice'
                                      ? { ...o, is_correct: i === idx }
                                      : i === idx
                                        ? { ...o, is_correct: !o.is_correct }
                                        : o
                                  ),
                                }))
                              }
                              className="h-4 w-4 accent-brand-600 cursor-pointer"
                            />
                            <input
                              type="text"
                              value={opt.option_text}
                              onChange={(e) =>
                                setQuestionForm((prev) => ({
                                  ...prev,
                                  options: prev.options.map((o, i) =>
                                    i === idx ? { ...o, option_text: e.target.value } : o
                                  ),
                                }))
                              }
                              placeholder={`Choice ${idx + 1}`}
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {questionForm.question_type === 'true_false' && (
                      <div className="flex gap-3">
                        {['true', 'false'].map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setQuestionForm({ ...questionForm, trueFalseCorrect: val })
                            }
                            className={`flex-1 rounded-lg border px-4 py-2 text-xs font-semibold capitalize cursor-pointer ${
                              questionForm.trueFalseCorrect === val
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {questionForm.trueFalseCorrect === val && (
                              <Check className="mr-1 inline h-3.5 w-3.5" />
                            )}
                            {val}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <Button type="submit" size="sm" disabled={busy}>
                        <Plus className="h-3.5 w-3.5" /> Add Question
                      </Button>
                    </div>
                  </form>

                  {(activeQuiz.questions || []).length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No questions added to this quiz yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                      {activeQuiz.questions.map((q, idx) => (
                        <div
                          key={q.question_id}
                          className="flex items-start justify-between gap-3 p-3.5 text-xs"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-900">
                                Q{idx + 1}. {q.question_text}
                              </span>
                              <Badge color="blue">
                                {QUESTION_TYPE_LABELS[q.question_type] || q.question_type}
                              </Badge>
                              <Badge color="slate">{Number(q.points)} pt</Badge>
                            </div>
                            {Array.isArray(q.options) && q.options.length > 0 && (
                              <p className="mt-1 text-slate-500">
                                {q.options
                                  .map((o) =>
                                    o.is_correct ? `${o.option_text} (✓)` : o.option_text
                                  )
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => requestDeleteQuestion(q.question_id)}
                            aria-label="Delete question"
                            className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MATERIALS & RUNNABLE CODE EXAMPLES */}
          {activeTab === 'materials' && (
            <div className="space-y-5">
              {allLessons.length === 0 ? (
                <EmptyState
                  icon={FolderOpen}
                  title="Add a lesson first"
                  description="Attach downloadable materials, reference links, and runnable code examples after creating at least one lesson."
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4">
                    <span className="text-xs font-semibold text-slate-700">Target Lesson</span>
                    <select
                      value={selectedLessonIdForAssets}
                      onChange={(e) => setSelectedLessonIdForAssets(e.target.value)}
                      className="max-w-md flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-brand-600 focus:bg-white"
                    >
                      {allLessons.map((l) => (
                        <option key={l.lesson_id} value={String(l.lesson_id)}>
                          {l.moduleTitle} → {l.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {loadingAssets ? (
                    <div className="flex items-center justify-center py-10 text-xs text-slate-500">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
                      <span>Loading materials &amp; examples...</span>
                    </div>
                  ) : (
                    <div className="grid gap-5 lg:grid-cols-2">
                      {/* Lesson Materials */}
                      <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <FileText className="h-4 w-4 text-brand-600" />
                          Lesson Materials ({lessonAssets.materials.length})
                        </h3>

                        <form
                          onSubmit={handleUploadMaterialFile}
                          className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                        >
                          <p className="text-xs font-semibold text-slate-700">
                            Upload File (PDF or Image)
                          </p>
                          <input
                            type="text"
                            value={materialFileTitle}
                            onChange={(e) => setMaterialFileTitle(e.target.value)}
                            placeholder="Display title (optional)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="file"
                              required
                              onChange={(e) => setMaterialFile(e.target.files?.[0] || null)}
                              className="flex-1 text-xs text-slate-600"
                            />
                            <Button type="submit" size="sm" disabled={busy || !materialFile}>
                              <UploadCloud className="h-3.5 w-3.5" /> Upload
                            </Button>
                          </div>
                        </form>

                        <form
                          onSubmit={handleAddMaterialLink}
                          className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                        >
                          <p className="text-xs font-semibold text-slate-700">Add External Link</p>
                          <input
                            type="text"
                            required
                            value={materialLinkForm.title}
                            onChange={(e) =>
                              setMaterialLinkForm({ ...materialLinkForm, title: e.target.value })
                            }
                            placeholder="Resource title (e.g. Official Documentation)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                          <div className="flex gap-2">
                            <input
                              type="url"
                              required
                              value={materialLinkForm.file_url}
                              onChange={(e) =>
                                setMaterialLinkForm({
                                  ...materialLinkForm,
                                  file_url: e.target.value,
                                })
                              }
                              placeholder="https://..."
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                            />
                            <Button type="submit" variant="secondary" size="sm" disabled={busy}>
                              <Plus className="h-3.5 w-3.5" /> Add
                            </Button>
                          </div>
                        </form>

                        <ul className="divide-y divide-slate-100 text-xs">
                          {lessonAssets.materials.length === 0 ? (
                            <li className="py-5 text-center text-slate-400">
                              No materials attached to this lesson yet.
                            </li>
                          ) : (
                            lessonAssets.materials.map((mat) => (
                              <li
                                key={mat.material_id}
                                className="flex items-center justify-between gap-2 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-slate-800">{mat.title}</p>
                                  <p className="text-[11px] uppercase text-slate-400">
                                    {mat.material_type}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => requestDeleteMaterial(mat)}
                                  aria-label="Delete material"
                                  className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            ))
                          )}
                        </ul>
                      </section>

                      {/* Runnable Code Examples */}
                      <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <Terminal className="h-4 w-4 text-brand-600" />
                          Interactive Code Examples ({lessonAssets.examples.length})
                        </h3>

                        <form
                          onSubmit={handleAddCodeExample}
                          className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                        >
                          <input
                            type="text"
                            required
                            value={exampleForm.title}
                            onChange={(e) =>
                              setExampleForm({ ...exampleForm, title: e.target.value })
                            }
                            placeholder="Example title (e.g. Flexbox Card Layout)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                          <textarea
                            rows={2}
                            value={exampleForm.html_code}
                            onChange={(e) =>
                              setExampleForm({ ...exampleForm, html_code: e.target.value })
                            }
                            placeholder="HTML markup..."
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] outline-none focus:border-brand-600"
                          />
                          <textarea
                            rows={2}
                            value={exampleForm.css_code}
                            onChange={(e) =>
                              setExampleForm({ ...exampleForm, css_code: e.target.value })
                            }
                            placeholder="CSS styles..."
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] outline-none focus:border-brand-600"
                          />
                          <textarea
                            rows={2}
                            value={exampleForm.js_code}
                            onChange={(e) =>
                              setExampleForm({ ...exampleForm, js_code: e.target.value })
                            }
                            placeholder="JavaScript code..."
                            className="w-full rounded-lg border border-slate-200 bg-white p-2 font-mono text-[11px] outline-none focus:border-brand-600"
                          />
                          <div className="flex justify-end">
                            <Button type="submit" size="sm" disabled={busy}>
                              <Plus className="h-3.5 w-3.5" /> Add Code Example
                            </Button>
                          </div>
                        </form>

                        <ul className="divide-y divide-slate-100 text-xs">
                          {lessonAssets.examples.length === 0 ? (
                            <li className="py-5 text-center text-slate-400">
                              No code examples attached to this lesson yet.
                            </li>
                          ) : (
                            lessonAssets.examples.map((ex) => (
                              <li
                                key={ex.example_id}
                                className="flex items-center justify-between gap-2 py-2.5"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-slate-800">{ex.title}</p>
                                  <p className="text-[11px] text-slate-400">
                                    {ex.is_runnable ? 'Runnable in Sandbox' : 'Read-only snippet'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => requestDeleteCodeExample(ex)}
                                  aria-label="Delete code example"
                                  className="rounded-md p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            ))
                          )}
                        </ul>
                      </section>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Edit Lesson Modal */}
      <Modal
        open={Boolean(editingLesson)}
        onClose={() => !busy && setEditingLesson(null)}
        title="Edit Lesson"
        subtitle={editingLesson?.title}
        size="lg"
      >
        {editingLesson && (
          <form onSubmit={handleSaveLessonEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">Lesson Title *</label>
              <input
                type="text"
                required
                minLength={2}
                value={editingLesson.title}
                onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Format</label>
                <select
                  value={editingLesson.content_type}
                  onChange={(e) =>
                    setEditingLesson({ ...editingLesson, content_type: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                >
                  <option value="text">Text</option>
                  <option value="video">Video</option>
                  <option value="interactive">Interactive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Duration (min)</label>
                <input
                  type="number"
                  min={1}
                  value={editingLesson.estimated_minutes}
                  onChange={(e) =>
                    setEditingLesson({ ...editingLesson, estimated_minutes: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Status</label>
                <select
                  value={editingLesson.status}
                  onChange={(e) => setEditingLesson({ ...editingLesson, status: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Video URL (Optional)
              </label>
              <input
                type="url"
                value={editingLesson.video_url}
                onChange={(e) =>
                  setEditingLesson({ ...editingLesson, video_url: e.target.value })
                }
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Lesson Body (HTML / Text)
              </label>
              <textarea
                rows={6}
                value={editingLesson.content_html}
                onChange={(e) =>
                  setEditingLesson({ ...editingLesson, content_html: e.target.value })
                }
                placeholder="Write your lesson content here..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs outline-none focus:border-brand-600"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editingLesson.is_preview}
                onChange={(e) =>
                  setEditingLesson({ ...editingLesson, is_preview: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-brand-600"
              />
              Allow free preview before enrollment
            </label>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => setEditingLesson(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={busy}>
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Lesson
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reusable Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => !busy && setConfirmState(null)}
        onConfirm={() => confirmState?.onConfirm?.()}
        title={confirmState?.title || 'Confirm delete'}
        message={confirmState?.message || ''}
        confirmLabel="Delete"
        variant="danger"
        loading={busy}
      />
    </div>
  );
}