import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X, FileText, Upload, Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

import pgrService from "@/services/pgr.service";
import api, { setPGRModalLoading } from "@/services/api";
import sectorService from "@/services/sector.service";
import { getAllEquipment } from "@/services/epi.service";
import FunctionDialog from "@/components/functions/FunctionDialog";
import SectorDialog from "@/components/sectors/SectorDialog";
import CreateRiskModal from "@/components/pgr/CreateRiskModal";
import { useAuth } from "@/context/AuthContext";
import { useUnit } from "@/context/UnitContext";

const CreatePGRModal = ({ open, onClose, onSuccess, companyId, editingPGR = null }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [functions, setFunctions] = useState([]);
  const [nextIdentifier, setNextIdentifier] = useState('');
  const [sectors, setSectors] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [risks, setRisks] = useState([]);
  const { toast } = useToast();
  const { user } = useAuth();
  const { selectedUnit } = useUnit();

  // Função para obter nome da empresa
  const getCompanyName = () => {
    // Debug detalhado para verificar dados disponíveis
    console.log('🏢 Debug empresa COMPLETO:', {
      userType: user?.type,
      userCompany: user?.company,
      userCompanyCapital: user?.Company,
      selectedUnit: selectedUnit,
      selectedUnitName: selectedUnit?.name,
      selectedUnitCompanyName: selectedUnit?.companyName,
      selectedUnitCompany: selectedUnit?.company,
      allSelectedUnitProps: selectedUnit ? Object.keys(selectedUnit) : []
    });

    // CORREÇÃO: Para usuários common, PRIORIZAR unidade selecionada
    if (user?.type === 'common') {
      // 1. Tentar nome da unidade selecionada (que representa a empresa)
      if (selectedUnit?.name) {
        console.log('✅ Usando nome da unidade selecionada:', selectedUnit.name);
        return selectedUnit.name;
      }

      // 2. Tentar companyName da unidade
      if (selectedUnit?.companyName) {
        console.log('✅ Usando companyName da unidade:', selectedUnit.companyName);
        return selectedUnit.companyName;
      }

      // 3. Tentar company.name da unidade
      if (selectedUnit?.company?.name) {
        console.log('✅ Usando company.name da unidade:', selectedUnit.company.name);
        return selectedUnit.company.name;
      }

      // 4. Fallback para empresa do usuário
      if (user?.company?.name) {
        console.log('⚠️ Fallback para empresa do usuário:', user.company.name);
        return user.company.name;
      }
    }

    // Para usuários master, usar o nome da empresa da unidade selecionada
    if (selectedUnit?.companyName) {
      console.log('✅ Master - usando companyName:', selectedUnit.companyName);
      return selectedUnit.companyName;
    }

    // Tentar outras propriedades possíveis
    if (user?.Company?.name) {
      console.log('⚠️ Usando Company (capital):', user.Company.name);
      return user.Company.name;
    }

    // Fallback
    console.log('❌ Nenhuma empresa encontrada - usando fallback');
    return 'Empresa não identificada';
  };

  // Dados do formulário
  const [formData, setFormData] = useState({
    // Bloco 1 - Dados Gerais
    companyId: companyId || '',
    dataElaboracao: '',
    dataValidade: '',
    responsavelTecnico: '',
    cargoResponsavel: '',
    documento: null,

    // Bloco 2 - Estrutura do PGR
    selectedFunctions: [], // Array de IDs das funções selecionadas
    selectedSectors: [],   // Array de IDs dos setores selecionados
    selectedRisks: [],     // Array de IDs dos riscos selecionados
    selectedEquipments: [], // Array de IDs dos EPIs selecionados
    numeroColaboradores: 0, // Calculado automaticamente

    // Bloco 3 - Informações Complementares
    observacoes: '',
    dataProximaRevisao: ''
  });

  // Estados para modais de criação
  const [showFunctionModal, setShowFunctionModal] = useState(false);
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [showRiskModal, setShowRiskModal] = useState(false);

  // Estados para filtros e busca
  const [functionSearch, setFunctionSearch] = useState('');
  const [sectorSearch, setSectorSearch] = useState('');
  const [selectedRiskTypes, setSelectedRiskTypes] = useState([]); // Mudança: array para múltiplos tipos
  const [riskSearch, setRiskSearch] = useState('');
  const [equipmentSearch, setEquipmentSearch] = useState('');

  // Estado para nome da empresa (reativo)
  const [currentCompanyName, setCurrentCompanyName] = useState('');

  // Carregar dados necessários
  useEffect(() => {
    if (open) {
      console.log('🔍 [MODAL EFFECT] Modal aberto, carregando dados...');
      console.log('🔍 [MODAL EFFECT] Estado:', {
        open,
        editingPGR: !!editingPGR,
        user: user?.email,
        selectedUnit: selectedUnit?.name,
        timestamp: new Date().toISOString()
      });

      try {
        loadInitialData();

        // ✅ CORREÇÃO EMERGENCIAL: Timeout de segurança para resetar flag
        setTimeout(() => {
          console.log('🔧 [MODAL EFFECT] Timeout de segurança - resetando flag PGR modal');
          setPGRModalLoading(false);
        }, 10000); // 10 segundos

      } catch (error) {
        console.error('❌ [MODAL EFFECT] Erro no useEffect:', error);
        console.error('❌ [MODAL EFFECT] Stack trace:', error.stack);
        setPGRModalLoading(false); // Resetar flag em caso de erro
      }
    } else {
      // ✅ CORREÇÃO: Resetar flag quando modal fechar
      setPGRModalLoading(false);
    }
  }, [open]);

  // Preencher formulário quando estiver editando
  useEffect(() => {
    if (editingPGR && open) {
      console.log('🔄 [EDIT] Preenchendo formulário com dados do PGR:', editingPGR);

      // 📦 QA LOG 6: Dados recebidos do backend para edição
      console.log("📦 [QA] Relacionamentos recebidos:", {
        pgrFunctions: editingPGR.pgrFunctions,
        pgrRisks: editingPGR.pgrRisks,
        pgrEquipments: editingPGR.pgrEquipments
      });

      // Extrair arrays de IDs das associações
      const selectedFunctions = editingPGR.pgrFunctions?.map(pf => pf.functionId) || [];
      const selectedSectors = [...new Set(editingPGR.pgrFunctions?.map(pf => pf.sectorId).filter(Boolean))] || [];
      const selectedRisks = editingPGR.pgrRisks?.map(pr => pr.riskId) || [];
      const selectedEquipments = editingPGR.pgrEquipments?.map(pe => pe.equipmentId) || [];

      setFormData({
        // Dados básicos
        companyId: editingPGR.companyId,
        dataElaboracao: editingPGR.dataElaboracao ? new Date(editingPGR.dataElaboracao).toISOString().split('T')[0] : '',
        dataValidade: editingPGR.dataValidade ? new Date(editingPGR.dataValidade).toISOString().split('T')[0] : '',
        responsavelTecnico: editingPGR.responsavelTecnico || '',
        cargoResponsavel: editingPGR.cargoResponsavel || '',
        documento: null, // Arquivo não pode ser pré-preenchido

        // Estrutura do PGR
        selectedFunctions,
        selectedSectors,
        selectedRisks,
        selectedEquipments,
        numeroColaboradores: 0, // Será recalculado

        // Informações complementares
        observacoes: editingPGR.observacoes || '',
        dataProximaRevisao: editingPGR.dataProximaRevisao ? new Date(editingPGR.dataProximaRevisao).toISOString().split('T')[0] : ''
      });

      console.log('✅ [EDIT] Formulário preenchido com sucesso');
    }
  }, [editingPGR, open]);

  // Atualizar nome da empresa quando modal abrir ou dados mudarem
  useEffect(() => {
    if (open) {
      const companyName = getCompanyName();
      setCurrentCompanyName(companyName);
      console.log('🏢 Empresa atualizada no modal:', companyName);
    } else {
      // Limpar estado quando modal fechar para forçar atualização na próxima abertura
      setCurrentCompanyName('');
    }
  }, [open, user, selectedUnit]);

  // Gerar identificador único via API
  const generateNextIdentifier = async () => {
    try {
      const response = await pgrService.generateIdentifier();
      return response.data.identifier;
    } catch (error) {
      console.error('Erro ao gerar identificador via API:', error);
      // Fallback: usar timestamp
      const currentYear = new Date().getFullYear();
      const timestamp = Date.now().toString().slice(-6);
      return `PGR-${currentYear}-${timestamp}`;
    }
  };

  const loadInitialData = async () => {
    try {
      // ✅ CORREÇÃO EMERGENCIAL: Desabilitar interceptor durante carregamento
      setPGRModalLoading(true);

      // 🔥 CORREÇÃO CRÍTICA: Enviar unitId para filtrar funções por unidade
      const unitId = selectedUnit?.id;
      const functionsUrl = unitId ? `/functions?unitId=${unitId}` : '/functions';

      console.log('🔍 [MODAL] Carregando dados iniciais:', {
        unitId: unitId,
        functionsUrl: functionsUrl
      });

      // ✅ CORREÇÃO EMERGENCIAL: Carregar dados individualmente para evitar logout
      let functionsResponse, sectorsResponse, equipmentsData, risksData;

      try {
        console.log('🔍 [MODAL] Carregando funções...');
        functionsResponse = await api.get(functionsUrl);
        console.log('✅ [MODAL] Funções carregadas:', functionsResponse.data?.data?.length || 0);
      } catch (error) {
        console.error('❌ [MODAL] Erro ao carregar funções:', error);
        functionsResponse = { data: { data: [] } };
      }

      try {
        console.log('🔍 [MODAL] Carregando setores...');
        sectorsResponse = await sectorService.getAllSectors();
        console.log('✅ [MODAL] Setores carregados:', sectorsResponse.data?.length || 0);
      } catch (error) {
        console.error('❌ [MODAL] Erro ao carregar setores:', error);
        sectorsResponse = { data: [] };
      }

      try {
        console.log('🔍 [MODAL] Carregando equipamentos...');
        equipmentsData = await getAllEquipment();
        console.log('✅ [MODAL] Equipamentos carregados:', equipmentsData?.length || 0);
      } catch (error) {
        console.error('❌ [MODAL] Erro ao carregar equipamentos:', error);
        equipmentsData = [];
      }

      try {
        console.log('🔍 [MODAL] Carregando riscos...');
        risksData = await pgrService.getAllRisks();
        console.log('✅ [MODAL] Riscos carregados:', risksData.data?.length || 0);
      } catch (error) {
        console.error('❌ [MODAL] Erro ao carregar riscos:', error);
        risksData = { data: [] };
      }

      setFunctions(functionsResponse.data.data || []);
      setSectors(sectorsResponse.data || []);
      setEquipments(equipmentsData || []);
      setRisks(risksData.data || []);

      // Se não estiver editando, gerar identificador único
      if (!editingPGR) {
        try {
          const identifier = await generateNextIdentifier();
          setNextIdentifier(identifier);
          console.log('🆔 [MODAL] Identificador gerado:', identifier);
        } catch (error) {
          console.error('❌ [MODAL] Erro ao gerar identificador:', error);
          // Fallback para identificador local
          const fallbackId = `PGR-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
          setNextIdentifier(fallbackId);
          console.log('🆔 [MODAL] Identificador fallback:', fallbackId);
        }
      }

      console.log('✅ [MODAL] Todos os dados carregados com sucesso');
    } catch (error) {
      console.error('❌ [MODAL] ERRO CRÍTICO ao carregar dados:', error);
      console.error('❌ [MODAL] Stack trace:', error.stack);

      // ✅ CORREÇÃO: NÃO mostrar toast de erro que pode causar problemas
      // toast({
      //   title: "Erro",
      //   description: "Não foi possível carregar os dados necessários",
      //   variant: "destructive",
      // });

      console.warn('⚠️ [MODAL] Continuando com dados vazios para evitar logout');
      setFunctions([]);
      setSectors([]);
      setEquipments([]);
      setRisks([]);
    } finally {
      // ✅ CORREÇÃO EMERGENCIAL: Reabilitar interceptor após carregamento
      setPGRModalLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validar tipo de arquivo - APENAS PDF
      if (file.type !== 'application/pdf') {
        toast({
          title: "Erro",
          description: "Apenas arquivos PDF são permitidos",
          variant: "destructive",
        });
        // Limpar o input
        e.target.value = '';
        return;
      }

      // Validar tamanho (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Erro",
          description: "O arquivo deve ter no máximo 10MB",
          variant: "destructive",
        });
        // Limpar o input
        e.target.value = '';
        return;
      }

      setFormData(prev => ({
        ...prev,
        documento: file
      }));
    }
  };

  const handleRemoveFile = () => {
    setFormData(prev => ({
      ...prev,
      documento: null
    }));
    // Limpar o input file
    const fileInput = document.getElementById('documento');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  // Funções para gerenciar seleções múltiplas
  const toggleSelection = (field, id) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(id)
        ? prev[field].filter(item => item !== id)
        : [...prev[field], id]
    }));
  };

  // Função para alternar tipos de risco selecionados
  const toggleRiskType = (type) => {
    setSelectedRiskTypes(prev => {
      const isSelected = prev.includes(type);
      return isSelected
        ? prev.filter(item => item !== type)
        : [...prev, type];
    });
  };

  // Função para remover tipo de risco
  const removeRiskType = (type) => {
    setSelectedRiskTypes(prev => prev.filter(item => item !== type));
  };

  // Mapeamento de tipos de risco para exibição
  const riskTypeLabels = {
    'fisico': 'Físico',
    'quimico': 'Químico',
    'biologico': 'Biológico',
    'ergonomico': 'Ergonômico',
    'psicossocial': 'Psicossocial',
    'acidente': 'Acidente'
  };

  const removeSelection = (field, id) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter(item => item !== id)
    }));
  };

  // Handlers para modais de criação
  const handleFunctionCreated = async () => {
    // Recarregar lista de funções
    try {
      // 🔥 CORREÇÃO CRÍTICA: Enviar unitId para filtrar funções por unidade
      const unitId = selectedUnit?.id;
      const functionsUrl = unitId ? `/functions?unitId=${unitId}` : '/functions';

      const response = await api.get(functionsUrl);
      const updatedFunctions = response.data.data || [];
      setFunctions(updatedFunctions);

      // Encontrar a função recém-criada (última da lista)
      if (updatedFunctions.length > functions.length) {
        const newFunction = updatedFunctions[updatedFunctions.length - 1];

        // Selecionar automaticamente a nova função
        setFormData(prev => ({
          ...prev,
          selectedFunctions: [...prev.selectedFunctions, newFunction.id]
        }));

        toast({
          title: "Sucesso",
          description: `Função "${newFunction.name}" criada e adicionada ao PGR`,
        });
      }
    } catch (error) {
      console.error('Erro ao recarregar funções:', error);
    }

    // Fechar modal
    setShowFunctionModal(false);
  };

  const handleSectorCreated = async () => {
    // Recarregar lista de setores
    try {
      const response = await sectorService.getAllSectors();
      const updatedSectors = response.data || [];
      setSectors(updatedSectors);

      // Encontrar o setor recém-criado (último da lista)
      if (updatedSectors.length > sectors.length) {
        const newSector = updatedSectors[updatedSectors.length - 1];

        // Selecionar automaticamente o novo setor
        setFormData(prev => ({
          ...prev,
          selectedSectors: [...prev.selectedSectors, newSector.id]
        }));

        toast({
          title: "Sucesso",
          description: `Setor "${newSector.name}" criado e adicionado ao PGR`,
        });
      }
    } catch (error) {
      console.error('Erro ao recarregar setores:', error);
    }

    // Fechar modal
    setShowSectorModal(false);
  };

  const handleRiskCreated = async () => {
    // Recarregar lista de riscos
    try {
      const risksData = await pgrService.getAllRisks();
      const updatedRisks = risksData.data || [];
      setRisks(updatedRisks);

      // Encontrar o risco recém-criado (último da lista)
      if (updatedRisks.length > risks.length) {
        const newRisk = updatedRisks[updatedRisks.length - 1];

        // Selecionar automaticamente o novo risco
        setFormData(prev => ({
          ...prev,
          selectedRisks: [...prev.selectedRisks, newRisk.id]
        }));

        toast({
          title: "Sucesso",
          description: `Risco "${newRisk.nome}" criado e adicionado ao PGR`,
        });
      }
    } catch (error) {
      console.error('Erro ao recarregar riscos:', error);
    }

    // Fechar modal
    setShowRiskModal(false);
  };

  // Calcular número de colaboradores expostos (lógica corrigida)
  const calculateEmployeeCount = () => {
    // ⚠️ NOTA: Esta é uma estimativa para preview
    // O cálculo real será feito no backend para evitar duplicatas

    const selectedFunctionIds = new Set(formData.selectedFunctions);
    const selectedSectorIds = new Set(formData.selectedSectors);

    // 🔧 CORREÇÃO: Calcular total baseado nas funções selecionadas
    let estimatedEmployees = 0;

    // Priorizar contagem por funções (mais específico)
    if (selectedFunctionIds.size > 0) {
      formData.selectedFunctions.forEach(functionId => {
        const func = functions.find(f => f.id === functionId);
        if (func && func.employeeCount) {
          estimatedEmployees += func.employeeCount;
        }
      });
    } else if (selectedSectorIds.size > 0) {
      // Se não há funções, usar setores
      formData.selectedSectors.forEach(sectorId => {
        const sector = sectors.find(s => s.id === sectorId);
        if (sector && sector.employeeCount) {
          estimatedEmployees += sector.employeeCount;
        }
      });
    }

    // 🔍 LOG para debug
    console.log('🔍 [CALC] Cálculo de colaboradores:', {
      selectedFunctions: formData.selectedFunctions,
      functionsData: formData.selectedFunctions.map(id => {
        const func = functions.find(f => f.id === id);
        return { id, name: func?.name, employeeCount: func?.employeeCount };
      }),
      totalCalculado: estimatedEmployees
    });

    return estimatedEmployees;
  };

  // 🔥 CORREÇÃO CRÍTICA: Estado para evitar loop infinito no cálculo
  const [totalEmployees, setTotalEmployees] = useState(0);

  // 🔥 CORREÇÃO: useEffect para atualizar total de colaboradores
  useEffect(() => {
    const total = calculateEmployeeCount();
    setTotalEmployees(total);
  }, [formData.selectedFunctions, formData.selectedSectors, functions, sectors]);

  // Filtrar funções por busca
  const getFilteredFunctions = () => {
    if (!functionSearch) return functions;
    return functions.filter(func =>
      func.name.toLowerCase().includes(functionSearch.toLowerCase()) ||
      func.description?.toLowerCase().includes(functionSearch.toLowerCase())
    );
  };

  // Filtrar setores por busca
  const getFilteredSectors = () => {
    if (!sectorSearch) return sectors;
    return sectors.filter(sector =>
      sector.name.toLowerCase().includes(sectorSearch.toLowerCase()) ||
      sector.description?.toLowerCase().includes(sectorSearch.toLowerCase())
    );
  };

  // Filtrar EPIs por busca
  const getFilteredEquipments = () => {
    if (!equipmentSearch) return equipments;
    return equipments.filter(equipment =>
      equipment.ca.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
      equipment.description.toLowerCase().includes(equipmentSearch.toLowerCase())
    );
  };

  // Filtrar riscos por busca e tipos selecionados
  const getFilteredRisks = () => {
    let filtered = risks;

    // Filtrar por tipos selecionados (múltiplos)
    if (selectedRiskTypes.length > 0) {
      filtered = filtered.filter(risk => selectedRiskTypes.includes(risk.tipo));
    }

    // Filtrar por busca
    if (riskSearch) {
      filtered = filtered.filter(risk =>
        risk.nome.toLowerCase().includes(riskSearch.toLowerCase()) ||
        risk.descricao?.toLowerCase().includes(riskSearch.toLowerCase())
      );
    }

    return filtered;
  };



  const nextStep = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // ✅ CORREÇÃO: Função para resetar completamente o modal
  const resetModal = () => {
    setCurrentStep(1);
    setFormData({
      // Bloco 1 - Dados Gerais
      companyId: companyId || '',
      dataElaboracao: '',
      dataValidade: '',
      responsavelTecnico: '',
      cargoResponsavel: '',
      // Bloco 2 - Seleções
      selectedFunctions: [],
      selectedSectors: [],
      selectedRisks: [],
      selectedEquipments: [],
      // Bloco 3 - Finalizações
      totalExpostos: 0,
      observacoes: '',
      dataProximaRevisao: ''
    });
    setTotalEmployees(0);
    setLoading(false);
  };

  // ✅ CORREÇÃO: Resetar modal quando fechar
  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleSubmit = async () => {
    // 🚨 PROTEÇÃO CRÍTICA: Previne múltiplas submissões
    if (loading) {
      console.log('⚠️ Submissão já em andamento, ignorando...');
      return;
    }

    try {
      setLoading(true); // 🔒 Bloqueia novas submissões

      // 🔍 QA LOG 1: Estado completo do formulário antes da validação
      console.log('🔍 [QA] Estado completo do formData antes da validação:', {
        ...formData,
        selectedFunctions: formData.selectedFunctions,
        selectedSectors: formData.selectedSectors,
        selectedRisks: formData.selectedRisks,
        selectedEquipments: formData.selectedEquipments
      });

      // Validações básicas
      if (!formData.dataElaboracao || !formData.dataValidade || !formData.responsavelTecnico || !formData.cargoResponsavel) {
        console.log('❌ [QA] Validação falhou - campos obrigatórios:', {
          dataElaboracao: formData.dataElaboracao,
          dataValidade: formData.dataValidade,
          responsavelTecnico: formData.responsavelTecnico,
          cargoResponsavel: formData.cargoResponsavel
        });
        toast({
          title: "Erro",
          description: "Preencha todos os campos obrigatórios",
          variant: "destructive",
        });
        return;
      }

      // Calcular total de expostos
      const totalExpostos = totalEmployees;

      // 🔍 QA LOG 2: Validação de arrays de relacionamentos
      console.log('🔍 [QA] Arrays de relacionamentos:', {
        selectedFunctions: {
          array: formData.selectedFunctions,
          length: formData.selectedFunctions?.length || 0,
          type: typeof formData.selectedFunctions
        },
        selectedSectors: {
          array: formData.selectedSectors,
          length: formData.selectedSectors?.length || 0,
          type: typeof formData.selectedSectors
        },
        selectedRisks: {
          array: formData.selectedRisks,
          length: formData.selectedRisks?.length || 0,
          type: typeof formData.selectedRisks
        },
        selectedEquipments: {
          array: formData.selectedEquipments,
          length: formData.selectedEquipments?.length || 0,
          type: typeof formData.selectedEquipments
        }
      });

      // Preparar dados para envio
      const pgrData = {
        identificador: editingPGR ? editingPGR.identificador : nextIdentifier,
        companyId: formData.companyId,
        unitId: selectedUnit?.id || null, // 🔥 CORREÇÃO CRÍTICA: Adicionar unitId
        dataElaboracao: formData.dataElaboracao,
        dataValidade: formData.dataValidade,
        responsavelTecnico: formData.responsavelTecnico,
        cargoResponsavel: formData.cargoResponsavel,
        observacoes: formData.observacoes,
        dataProximaRevisao: formData.dataProximaRevisao,
        totalExpostos: totalExpostos, // 🔥 CORREÇÃO CRÍTICA: Enviar total de expostos
        functions: formData.selectedFunctions.map((functionId, index) => {
          // 🔧 CORREÇÃO CRÍTICA: Calcular colaboradores específicos por função
          const func = functions.find(f => f.id === functionId);
          const numeroColaboradores = func?.employeeCount || 0;

          // 🔥 CORREÇÃO CRÍTICA: Associar setor correspondente à função
          // Se há setores suficientes, usar o índice correspondente
          // Senão, usar o primeiro setor disponível
          const sectorId = formData.selectedSectors[index] || formData.selectedSectors[0] || null;

          return {
            functionId,
            sectorId: sectorId,
            numeroColaboradores: numeroColaboradores
          };
        }),
        risks: formData.selectedRisks.map(riskId => ({
          riskId,
          functionId: formData.selectedFunctions[0] || null, // Por simplicidade, usar primeira função
          nivelRisco: 'medio', // Valor padrão
          medidasControle: 'Conforme especificado no PGR'
        })),
        equipments: formData.selectedEquipments.map(equipmentId => ({
          equipmentId,
          functionId: formData.selectedFunctions[0] || null, // Por simplicidade, usar primeira função
          obrigatorio: true, // Valor padrão
          observacoes: ''
        }))
      };

      // 🚀 QA LOG 3: Payload final enviado para API
      console.log("🚀 [QA] Payload enviado para API [Novo PGR]:", pgrData);
      console.log("🚀 [QA] Payload stringified:", JSON.stringify(pgrData, null, 2));
      console.log("🔍 [UNIT DEBUG] selectedUnit:", selectedUnit);
      console.log("🔍 [UNIT DEBUG] unitId no payload:", pgrData.unitId);

      if (editingPGR) {
        // Editar PGR existente
        const response = await pgrService.updatePGR(editingPGR.id, pgrData, formData.documento);

        if (response.success) {
          // Mostra mensagem de sucesso ANTES de fechar
          toast({
            title: "Sucesso",
            description: "PGR atualizado com sucesso",
          });

          // Atualiza lista em tempo real E chama toast na página pai
          onSuccess(response.data);

          // Fecha o formulário com delay para garantir que toast seja exibido
          setTimeout(() => {
            handleClose();
          }, 500);
        }
      } else {
        // Criar novo PGR
        const response = await pgrService.createPGR(pgrData, formData.documento);

        if (response.success) {
          // Mostra mensagem de sucesso ANTES de fechar
          toast({
            title: "Sucesso",
            description: `PGR ${response.data.identificador} criado com sucesso`,
          });

          // Atualiza lista em tempo real E chama toast na página pai
          onSuccess(response.data);

          // Fecha o formulário com delay para garantir que toast seja exibido
          setTimeout(() => {
            handleClose();
          }, 500);
        }
      }

    } catch (error) {
      // ✅ CORREÇÃO: Log detalhado para debug
      console.error('🚨 [PGR] Erro ao criar/editar PGR:', error);
      console.error('🚨 [PGR] Status:', error.response?.status);
      console.error('🚨 [PGR] Data:', error.response?.data);
      console.error('🚨 [PGR] Headers:', error.response?.headers);

      // ✅ CORREÇÃO: NÃO fazer logout em erros de PGR
      if (error.response?.status === 401) {
        console.warn('⚠️ [PGR] Erro 401 - mas NÃO fazendo logout aqui');
      }

      toast({
        title: "Erro",
        description: error.response?.data?.message || "Não foi possível criar o PGR",
        variant: "destructive",
      });
    } finally {
      // Sempre libera loading, independente do resultado
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={handleClose} />
      <Card className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto mx-4">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {editingPGR ? 'Editar PGR' : 'Novo PGR'} - Etapa {currentStep} de 3
            </CardTitle>
            <CardDescription>
              {currentStep === 1 && "Dados gerais do PGR"}
              {currentStep === 2 && "Estrutura do PGR (funções, riscos e EPIs)"}
              {currentStep === 3 && "Informações complementares"}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Indicador de progresso */}
          <div className="flex items-center justify-center space-x-4 mb-6">
            {[1, 2, 3].map((step) => (
              <div key={step} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step === currentStep
                    ? 'text-white'
                    : step < currentStep
                      ? 'text-white'
                      : 'bg-gray-200 text-gray-600'
                }`} style={{
                  backgroundColor: step <= currentStep ? '#1D493C' : undefined
                }}>
                  {step}
                </div>
                {step < 3 && (
                  <div className={`w-12 h-1 mx-2 ${
                    step < currentStep ? 'bg-gray-200' : 'bg-gray-200'
                  }`} style={{
                    backgroundColor: step < currentStep ? '#1D493C' : undefined
                  }} />
                )}
              </div>
            ))}
          </div>

          {/* Etapa 1 - Dados Gerais */}
          {currentStep === 1 && (
            <div className="space-y-4">
              {/* Campo Empresa */}
              <div>
                <Label htmlFor="empresa">Empresa *</Label>
                <Input
                  id="empresa"
                  value={currentCompanyName}
                  readOnly
                  className="bg-gray-50 cursor-not-allowed"
                  placeholder="Empresa selecionada na sidebar"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Esta é uma seleção automática. Quer escolher outra empresa? Vá em 'Instituição'.
                </p>
              </div>

              {/* Campo Identificador */}
              <div>
                <Label htmlFor="identificador">Identificador do PGR</Label>
                <Input
                  id="identificador"
                  value={editingPGR ? editingPGR.identificador : nextIdentifier || "Carregando..."}
                  readOnly
                  className="bg-gray-50 cursor-not-allowed font-mono"
                  placeholder="Ex: PGR-2025-001"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {editingPGR
                    ? "Identificador único deste PGR para rastreabilidade e vinculação com PCMSO"
                    : "Este será o identificador único do seu PGR para rastreabilidade e vinculação com PCMSO"
                  }
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dataElaboracao">Data de Elaboração *</Label>
                  <Input
                    id="dataElaboracao"
                    type="date"
                    value={formData.dataElaboracao}
                    onChange={(e) => handleInputChange('dataElaboracao', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="dataValidade">Data de Validade *</Label>
                  <Input
                    id="dataValidade"
                    type="date"
                    value={formData.dataValidade}
                    onChange={(e) => handleInputChange('dataValidade', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="responsavelTecnico">Responsável Técnico *</Label>
                  <Input
                    id="responsavelTecnico"
                    value={formData.responsavelTecnico}
                    onChange={(e) => handleInputChange('responsavelTecnico', e.target.value)}
                    placeholder="Nome do responsável técnico"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="cargoResponsavel">Cargo/Função do Responsável *</Label>
                  <Input
                    id="cargoResponsavel"
                    value={formData.cargoResponsavel}
                    onChange={(e) => handleInputChange('cargoResponsavel', e.target.value)}
                    placeholder="Ex: Engenheiro de Segurança do Trabalho"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="documento">Documento Digital (PDF)</Label>
                <div className="mt-2 space-y-3">
                  {!formData.documento ? (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                      <Input
                        id="documento"
                        type="file"
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <label
                        htmlFor="documento"
                        className="cursor-pointer flex flex-col items-center space-y-2"
                      >
                        <Upload className="h-8 w-8 text-gray-400" />
                        <span className="text-sm font-medium text-gray-700">
                          Clique para selecionar um arquivo PDF
                        </span>
                        <span className="text-xs text-gray-500">
                          Máximo 10MB
                        </span>
                      </label>
                    </div>
                  ) : (
                    <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-5 w-5 text-red-600" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {formData.documento.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(formData.documento.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleRemoveFile}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Etapa 2 - Estrutura do PGR */}
          {currentStep === 2 && (
            <div className="space-y-8">
              {/* Funções Previstas no PGR */}
              <div className="space-y-4">
                <Label className="text-base font-medium">Funções Previstas no PGR</Label>

                <div className="border rounded-lg p-4 space-y-4">
                  <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-dashed border-gray-300 rounded">
                    {formData.selectedFunctions.map(functionId => {
                      const func = functions.find(f => f.id === functionId);
                      return func ? (
                        <Badge key={functionId} variant="secondary" className="flex items-center gap-1">
                          {func.name}
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-red-600"
                            onClick={() => removeSelection('selectedFunctions', functionId)}
                          />
                        </Badge>
                      ) : null;
                    })}
                    {formData.selectedFunctions.length === 0 && (
                      <span className="text-gray-500 text-sm">Nenhuma função selecionada</span>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label>Buscar Função</Label>
                      <Input
                        placeholder="Digite para buscar funções..."
                        value={functionSearch}
                        onChange={(e) => setFunctionSearch(e.target.value)}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <Label>Selecionar Função</Label>
                      <Select onValueChange={(value) => toggleSelection('selectedFunctions', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha uma função..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                          {getFilteredFunctions().filter(f => !formData.selectedFunctions.includes(f.id)).map((func) => (
                            <SelectItem key={func.id} value={func.id}>
                              {func.name}
                              {func.description && (
                                <span className="text-xs text-gray-500 ml-2">
                                  - {func.description.substring(0, 50)}...
                                </span>
                              )}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Ou Criar Nova Função</Label>
                      <Button
                        variant="outline"
                        onClick={() => setShowFunctionModal(true)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Criar Nova Função
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Setores Vinculados */}
              <div className="space-y-4">
                <Label className="text-base font-medium">Setores Vinculados</Label>

                <div className="border rounded-lg p-4 space-y-4">
                  <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-dashed border-gray-300 rounded">
                    {formData.selectedSectors.map(sectorId => {
                      const sector = sectors.find(s => s.id === sectorId);
                      return sector ? (
                        <Badge key={sectorId} variant="secondary" className="flex items-center gap-1">
                          {sector.name}
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-red-600"
                            onClick={() => removeSelection('selectedSectors', sectorId)}
                          />
                        </Badge>
                      ) : null;
                    })}
                    {formData.selectedSectors.length === 0 && (
                      <span className="text-gray-500 text-sm">Nenhum setor selecionado</span>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label>Buscar Setor</Label>
                      <Input
                        placeholder="Digite para buscar setores..."
                        value={sectorSearch}
                        onChange={(e) => setSectorSearch(e.target.value)}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <Label>Selecionar Setor</Label>
                      <Select onValueChange={(value) => toggleSelection('selectedSectors', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha um setor..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                          {getFilteredSectors().filter(s => !formData.selectedSectors.includes(s.id)).map((sector) => (
                            <SelectItem key={sector.id} value={sector.id}>
                              {sector.name}
                              {sector.description && (
                                <span className="text-xs text-gray-500 ml-2">
                                  - {sector.description.substring(0, 50)}...
                                </span>
                              )}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Ou Criar Novo Setor</Label>
                      <Button
                        variant="outline"
                        onClick={() => setShowSectorModal(true)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Criar Novo Setor
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Riscos Associados */}
              <div className="space-y-4">
                <Label className="text-base font-medium">Riscos Associados</Label>

                <div className="border rounded-lg p-4 space-y-4">
                  {/* Tipos de Risco Selecionados para Filtro - PRIMEIRO */}
                  <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-dashed border-gray-300 rounded">
                    {selectedRiskTypes.map(type => (
                      <Badge key={type} variant="secondary" className="flex items-center gap-1">
                        {riskTypeLabels[type]}
                        <X
                          className="h-3 w-3 cursor-pointer hover:text-red-600"
                          onClick={() => removeRiskType(type)}
                        />
                      </Badge>
                    ))}
                    {selectedRiskTypes.length === 0 && (
                      <span className="text-gray-500 text-sm">Nenhum tipo filtrado - mostrando todos os tipos</span>
                    )}
                  </div>

                  {/* Riscos Selecionados - SEGUNDO */}
                  <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-dashed border-gray-300 rounded">
                    {formData.selectedRisks.map(riskId => {
                      const risk = risks.find(r => r.id === riskId);
                      return risk ? (
                        <Badge key={riskId} variant="secondary" className="flex items-center gap-1">
                          {risk.nome}
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-red-600"
                            onClick={() => removeSelection('selectedRisks', riskId)}
                          />
                        </Badge>
                      ) : null;
                    })}
                    {formData.selectedRisks.length === 0 && (
                      <span className="text-gray-500 text-sm">Nenhum risco selecionado</span>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label>Buscar Risco</Label>
                      <Input
                        value={riskSearch}
                        onChange={(e) => setRiskSearch(e.target.value)}
                        placeholder="Digite para buscar riscos..."
                      />
                    </div>

                    <div>
                      <Label>Filtrar por Tipo</Label>
                      <Select onValueChange={(value) => toggleRiskType(value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha tipos para filtrar..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                          {Object.entries(riskTypeLabels)
                            .filter(([type]) => !selectedRiskTypes.includes(type))
                            .map(([type, label]) => (
                              <SelectItem key={type} value={type}>
                                {label}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Selecionar Risco</Label>
                      <Select onValueChange={(value) => toggleSelection('selectedRisks', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Escolha um risco..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                          {getFilteredRisks().filter(r => !formData.selectedRisks.includes(r.id)).map((risk) => (
                            <SelectItem key={risk.id} value={risk.id}>
                              {risk.nome}
                              <span className="text-xs text-gray-500 ml-2">
                                - {risk.tipo}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Ou Criar Novo Risco</Label>
                      <Button
                        variant="outline"
                        onClick={() => setShowRiskModal(true)}
                        className="w-full"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Criar Novo Risco
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* EPIs Recomendados */}
              <div className="space-y-4">
                <Label className="text-base font-medium">EPIs Recomendados</Label>

                <div className="border rounded-lg p-4 space-y-4">
                  {/* EPIs Selecionados */}
                  <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border border-dashed border-gray-300 rounded">
                    {formData.selectedEquipments.map(equipmentId => {
                      const equipment = equipments.find(e => e.id === equipmentId);
                      return equipment ? (
                        <Badge key={equipmentId} variant="secondary" className="flex items-center gap-1">
                          CA {equipment.ca} - {equipment.description.substring(0, 30)}...
                          <X
                            className="h-3 w-3 cursor-pointer hover:text-red-600"
                            onClick={() => removeSelection('selectedEquipments', equipmentId)}
                          />
                        </Badge>
                      ) : null;
                    })}
                    {formData.selectedEquipments.length === 0 && (
                      <span className="text-gray-500 text-sm">Nenhum EPI selecionado</span>
                    )}
                  </div>

                  {/* Campo de Busca para EPIs */}
                  <div>
                    <Label>Buscar EPIs</Label>
                    <Input
                      value={equipmentSearch}
                      onChange={(e) => setEquipmentSearch(e.target.value)}
                      placeholder="Digite CA ou descrição do EPI..."
                      className="w-full"
                    />
                  </div>

                  {/* Selecionar EPI */}
                  <div>
                    <Label>Selecionar EPI</Label>
                    <Select onValueChange={(value) => toggleSelection('selectedEquipments', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Escolha um EPI..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-[200px]">
                        {getFilteredEquipments().filter(e => !formData.selectedEquipments.includes(e.id)).map((equipment) => (
                          <SelectItem key={equipment.id} value={equipment.id}>
                            CA {equipment.ca} - {equipment.description}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="text-xs text-gray-500 italic">
                    💡 Se faltarem EPIs no sistema, você pode salvar o PGR e editar os EPIs posteriormente.
                  </div>
                </div>
              </div>

              {/* Número de Colaboradores */}
              <div className="space-y-4">
                <Label className="text-base font-medium">Número de Colaboradores Expostos</Label>

                <div className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">Colaboradores Calculados Automaticamente</div>
                      <div className="text-sm text-gray-600 mt-1">
                        Baseado nos setores e funções selecionados
                      </div>

                      {/* Detalhamento do cálculo */}
                      <div className="mt-3 space-y-1">
                        {formData.selectedSectors.length > 0 && (
                          <div className="text-xs text-gray-600">
                            <span className="font-medium">Setores:</span> {formData.selectedSectors.length} selecionado(s)
                          </div>
                        )}
                        {formData.selectedFunctions.length > 0 && (
                          <div className="text-xs text-gray-600">
                            <span className="font-medium">Funções:</span> {formData.selectedFunctions.length} selecionada(s)
                          </div>
                        )}
                        {(formData.selectedSectors.length === 0 && formData.selectedFunctions.length === 0) && (
                          <div className="text-xs text-amber-600">
                            ⚠️ Selecione setores ou funções para calcular colaboradores
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-3xl font-bold text-gray-900">
                        {totalEmployees}
                      </div>
                      <div className="text-xs text-gray-500">colaboradores</div>
                    </div>
                  </div>

                  <div className="text-xs text-gray-500 mt-4 p-2 bg-gray-100 rounded border-l-4 border-gray-400">
                    💡 Este número se ajusta automaticamente conforme colaboradores são admitidos/desligados ou mudam de setor/função.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Etapa 3 - Informações Complementares */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="observacoes">Observações Gerais</Label>
                <Textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) => handleInputChange('observacoes', e.target.value)}
                  placeholder="Observações sobre o PGR..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="dataProximaRevisao">Data da Próxima Revisão Planejada</Label>
                <Input
                  id="dataProximaRevisao"
                  type="date"
                  value={formData.dataProximaRevisao}
                  onChange={(e) => handleInputChange('dataProximaRevisao', e.target.value)}
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Periodicidade prevista de atualização do PGR (opcional)
                </p>
              </div>
            </div>
          )}

          {/* Botões de navegação */}
          <div className="flex items-center justify-between pt-6 border-t">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Anterior
            </Button>

            <div className="flex space-x-2">
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              
              {currentStep < 3 ? (
                <Button onClick={nextStep}>
                  Próximo
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={loading}>
                  {loading ? "Salvando..." : "Salvar PGR"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modais de Criação - Sobrepostos com z-index maior */}
      <FunctionDialog
        open={showFunctionModal}
        onOpenChange={setShowFunctionModal}
        functionData={null}
        onSaved={handleFunctionCreated}
      />

      <SectorDialog
        open={showSectorModal}
        onOpenChange={setShowSectorModal}
        sectorData={null}
        onSaved={handleSectorCreated}
      />

      <CreateRiskModal
        open={showRiskModal}
        onClose={() => setShowRiskModal(false)}
        onSuccess={handleRiskCreated}
      />
    </div>
  );
};

export default CreatePGRModal;
