/* Gerado por scripts/gerar-servicos-conector.ts a partir de src/data/servicosCatalogo.ts. Não edite à mão. */
export const SERVICOS_BASE = [
 {
  "id": "combate-incendio-cbm",
  "nome": "Sistemas de Combate a Incêndio e CBM",
  "norma": "CBMPE · NBR 13714 · NBR 12693 · NBR 10897",
  "descricao": "Inspeção, avaliação e adequação técnica de sistemas de prevenção e combate a incêndio para vistorias do Corpo de Bombeiros.",
  "subtipos": [
   {
    "id": "incendio-inspecao-sistemas",
    "nome": "Inspeção de Sistemas de Combate a Incêndio",
    "normaRef": "CBMPE · NBR 13714 · NBR 12693 · NBR 10897",
    "detalhe": "Verificação de extintores, hidrantes, mangotinhos, bombas e sistemas de sprinklers conforme projeto e exigências aplicáveis.",
    "checklistSugerido": [
     "[1.1.1] Projeto aprovado e documentação",
     "[1.1.2] Extintores: tipo, quantidade e distribuição",
     "[1.1.3] Extintores: condição individual",
     "[1.1.4] Hidrantes e caixas de abrigo",
     "[1.1.5] Mangotinhos",
     "[1.1.6] Bombas de incêndio e reserva de água",
     "[1.1.7] Sprinklers",
     "[1.1.8] Tubulações, válvulas e registro de recalque",
     "[1.1.9] Sinalização de segurança e iluminação de emergência"
    ],
    "secoesSugeridas": [
     "Inspeção de Sistemas de Combate a Incêndio"
    ]
   },
   {
    "id": "incendio-adequacao-avcb",
    "nome": "Diagnóstico de Adequação para AVCB / CLCB",
    "normaRef": "CBMPE · Normas Técnicas do CBM · ABNT aplicáveis",
    "detalhe": "Levantamento de pendências documentais e de campo para preparação da edificação à vistoria do Corpo de Bombeiros.",
    "checklistSugerido": [
     "[1.2.1] Dados da edificação",
     "[1.2.2] Documentos do processo",
     "[1.2.3] Medidas exigidas x instaladas",
     "[1.2.4] Saídas de emergência",
     "[1.2.5] Alarme e detecção",
     "[1.2.6] Brigada e plano de emergência",
     "[1.2.7] Instalações elétricas e SPDA",
     "[1.2.8] Gás combustível e riscos específicos",
     "[1.2.9] Lista de pendências"
    ],
    "secoesSugeridas": [
     "Diagnóstico de Adequação para AVCB / CLCB"
    ]
   }
  ]
 },
 {
  "id": "transporte-vertical-elevadores",
  "nome": "Transporte Vertical e Elevadores",
  "norma": "ABNT NBR 16858 · ABNT NBR 16083 · Legislação local",
  "descricao": "Inspeção técnica e avaliação de segurança de elevadores e equipamentos de transporte vertical.",
  "subtipos": [
   {
    "id": "elevador-inspecao-seguranca",
    "nome": "Inspeção de Segurança e Condição Operacional de Elevadores",
    "normaRef": "ABNT NBR 16858 · ABNT NBR 16083 · Legislação municipal aplicável",
    "detalhe": "Avaliação técnica de elevadores de passageiros e carga, casa de máquinas, poço, cabina, portas e dispositivos de segurança.",
    "checklistSugerido": [
     "[2.1.1] Identificação e documentos",
     "[2.1.2] Casa de máquinas",
     "[2.1.3] Máquina, freio e quadro de comando",
     "[2.1.4] Cabos de tração e polias",
     "[2.1.5] Poço",
     "[2.1.6] Cabina",
     "[2.1.7] Portas de pavimento e de cabina",
     "[2.1.8] Dispositivos de segurança",
     "[2.1.9] Alarme e comunicação",
     "[2.1.10] Nivelamento e desempenho"
    ],
    "secoesSugeridas": [
     "Inspeção de Segurança e Condição Operacional de Elevadores"
    ]
   },
   {
    "id": "elevador-auditoria-manutencao",
    "nome": "Auditoria de Manutenção e Conformidade de Elevadores",
    "normaRef": "ABNT NBR 16083 · ABNT NBR 16858",
    "detalhe": "Análise de registros, plano de manutenção e evidências dos serviços executados pela empresa conservadora.",
    "checklistSugerido": [
     "[2.2.1] Contrato e responsável técnico da conservadora",
     "[2.2.2] Plano de manutenção",
     "[2.2.3] Registros de visitas",
     "[2.2.4] Evidências dos serviços",
     "[2.2.5] Livro ou registro de ocorrências",
     "[2.2.6] Peças substituídas",
     "[2.2.7] Pendências anteriores",
     "[2.2.8] Confronto com a inspeção de campo"
    ],
    "secoesSugeridas": [
     "Auditoria de Manutenção e Conformidade de Elevadores"
    ]
   }
  ]
 },
 {
  "id": "saneamento-bombeamento",
  "nome": "Saneamento e Sistemas de Bombeamento",
  "norma": "ABNT NBR 12214 · ABNT NBR 12208 · NR-12",
  "descricao": "Inspeção mecânica e avaliação operacional de conjuntos motobomba, estações elevatórias e sistemas de saneamento.",
  "subtipos": [
   {
    "id": "bombeamento-inspecao",
    "nome": "Inspeção de Conjuntos Motobomba e Estações Elevatórias",
    "normaRef": "ABNT NBR 12214 · ABNT NBR 12208 · NR-12",
    "detalhe": "Avaliação de bombas, motores, acoplamentos, bases, tubulações, válvulas e condições de operação de estações elevatórias.",
    "checklistSugerido": [
     "[3.1.1] Identificação do conjunto",
     "[3.1.2] Bomba: carcaça e vedação",
     "[3.1.3] Motor",
     "[3.1.4] Acoplamento e proteções",
     "[3.1.5] Base e fixação",
     "[3.1.6] Tubulações, válvulas e juntas",
     "[3.1.7] Instrumentação e comando",
     "[3.1.8] Poço de sucção e reservatórios",
     "[3.1.9] Condições de operação",
     "[3.1.10] Segurança da instalação"
    ],
    "secoesSugeridas": [
     "Inspeção de Conjuntos Motobomba e Estações Elevatórias"
    ]
   },
   {
    "id": "bombeamento-desempenho",
    "nome": "Avaliação de Desempenho e Confiabilidade de Sistemas de Bombeamento",
    "normaRef": "ABNT NBR 12214 · ABNT NBR 12208",
    "detalhe": "Análise das condições de operação, manutenção e desempenho do sistema para identificar perdas, falhas recorrentes e oportunidades de melhoria.",
    "checklistSugerido": [
     "[3.2.1] Dados de projeto e de operação",
     "[3.2.2] Medições em campo",
     "[3.2.3] Comparação com a curva da bomba",
     "[3.2.4] Histórico de falhas",
     "[3.2.5] Plano e registros de manutenção",
     "[3.2.6] Perdas e ineficiências",
     "[3.2.7] Redundância e reserva",
     "[3.2.8] Oportunidades de melhoria"
    ],
    "secoesSugeridas": [
     "Avaliação de Desempenho e Confiabilidade de Sistemas de Bombeamento"
    ]
   }
  ]
 },
 {
  "id": "nr12-projetos",
  "nome": "Adequação à NR-12 e projetos mecânicos",
  "norma": "NR-12 · NBR ISO 12100",
  "descricao": "Apreciação de risco, projeto de proteções mecânicas, enclausuramento e documentação técnica oficial.",
  "subtipos": [
   {
    "id": "nr12-hrn",
    "nome": "Laudo de Apreciação / Análise de Risco (HRN e NBR ISO 12100)",
    "normaRef": "NR-12 item 12.38 · ISO 12100",
    "detalhe": "Identificação de perigos mecânicos, estimativa de risco quantitativa (HRN) e definição de Categoria de Segurança requerida (PLr).",
    "checklistSugerido": [
     "[4.1.1] Identificação da máquina",
     "[4.1.2] Limites da máquina",
     "[4.1.3] Perigos mecânicos",
     "[4.1.4] Perigos elétricos e outros",
     "[4.1.5] Fases de operação e intervenção",
     "[4.1.6] Estimativa de risco (HRN)",
     "[4.1.7] Categoria de segurança requerida (PLr)",
     "[4.1.8] Medidas existentes e recomendadas",
     "[4.1.9] Registro e rastreabilidade"
    ],
    "secoesSugeridas": [
     "Laudo de Apreciação / Análise de Risco (HRN e NBR ISO 12100)"
    ]
   },
   {
    "id": "nr12-protecoes",
    "nome": "Laudo de Adequação de Proteções Físicas e Intertravamentos",
    "normaRef": "NR-12 Anexos e NBR ISO 13849",
    "detalhe": "Dimensionamento de proteções em policarbonato/chapa, distâncias de segurança e chaves de intertravamento codificadas com bloqueio.",
    "checklistSugerido": [
     "[4.2.1] Proteções fixas",
     "[4.2.2] Proteções móveis",
     "[4.2.3] Distâncias de segurança",
     "[4.2.4] Chaves de intertravamento",
     "[4.2.5] Dispositivos de parada de emergência",
     "[4.2.6] Cortinas de luz e sensores",
     "[4.2.7] Circuito de segurança",
     "[4.2.8] Teste funcional",
     "[4.2.9] Sinalização e manual"
    ],
    "secoesSugeridas": [
     "Laudo de Adequação de Proteções Físicas e Intertravamentos"
    ]
   },
   {
    "id": "nr12-retrofit",
    "nome": "Laudo de Validação / Retrofit de Segurança em Máquinas",
    "normaRef": "NR-12 · ABNT NBR 14153",
    "detalhe": "Atestação e validação técnica das alterações mecânicas e elétricas implementadas com liberação formal para operação segura.",
    "checklistSugerido": [
     "[4.3.1] Escopo das alterações",
     "[4.3.2] Documentação do retrofit",
     "[4.3.3] Componentes instalados",
     "[4.3.4] Montagem mecânica",
     "[4.3.5] Montagem elétrica",
     "[4.3.6] Validação das funções de segurança",
     "[4.3.7] Riscos residuais",
     "[4.3.8] Liberação para operação"
    ],
    "secoesSugeridas": [
     "Laudo de Validação / Retrofit de Segurança em Máquinas"
    ]
   },
   {
    "id": "nr12-projetos-cad",
    "nome": "Projetos Mecânicos Executivos 2D/3D em CAD com ART",
    "normaRef": "CREA-PE · ABNT",
    "detalhe": "Modelagem 3D, detalhamento para caldeiraria e usinagem, memoriais descritivos de cálculo estrutural e ART de projeto e execução.",
    "checklistSugerido": [
     "Modelagem 3D paramétrica e desenhos executivos 2D",
     "Memorial de cálculo estrutural e dimensionamento de soldas",
     "Especificação de materiais e tratamentos térmicos/anticorrosivos",
     "Lista de materiais (BOM) para manufatura e montagem",
     "Anotação de Responsabilidade Técnica (ART) de projeto"
    ],
    "secoesSugeridas": [
     "1. Escopo e Premissas de Projeto",
     "2. Memória de Cálculo Mecânico e Esforços",
     "3. Especificações Técnicas de Materiais e Soldagem",
     "4. Pranchas de Detalhamento CAD e Tolerâncias"
    ]
   }
  ]
 },
 {
  "id": "maquinas-pesadas",
  "nome": "Laudo de máquinas pesadas",
  "norma": "NR-11 · NR-12 · NR-18",
  "descricao": "Inspeção de conformidade operacional, segurança de tráfego e estruturas de proteção (ROPS/FOPS).",
  "subtipos": [
   {
    "id": "maq-integridade",
    "nome": "Laudo de Integridade Estrutural e Segurança Operacional (NR-12 / NR-18)",
    "normaRef": "NR-12 Anexo XI · NR-18",
    "detalhe": "Vistoria minuciosa de escavadeiras hidráulicas, retroescavadeiras e pás carregadeiras (chassi, freios, direção, pinos e cilindros).",
    "checklistSugerido": [
     "[5.1.1] Identificação",
     "[5.1.2] Chassi e estrutura",
     "[5.1.3] Lança, braço e caçamba",
     "[5.1.4] Pinos, buchas e articulações",
     "[5.1.5] Cilindros e sistema hidráulico",
     "[5.1.6] Freios e direção",
     "[5.1.7] Trem de rolamento",
     "[5.1.8] Cabine, bancos, cinto e acessos",
     "[5.1.9] Dispositivos de segurança",
     "[5.1.10] Proteções e sinalização"
    ],
    "secoesSugeridas": [
     "Laudo de Integridade Estrutural e Segurança Operacional (NR-12 / NR-18)"
    ]
   },
   {
    "id": "maq-rops-fops",
    "nome": "Laudo de Conformidade de Estruturas de Proteção (ROPS / FOPS)",
    "normaRef": "ABNT NBR ISO 3471 (ROPS) e ISO 3449 (FOPS)",
    "detalhe": "Atestação da integridade estrutural das cabines de proteção contra capotamento (ROPS) e queda de materiais pesados (FOPS).",
    "checklistSugerido": [
     "[5.2.1] Placa e certificação da estrutura",
     "[5.2.2] Compatibilidade com a máquina",
     "[5.2.3] Integridade estrutural",
     "[5.2.4] Fixação e parafusos",
     "[5.2.5] Modificações",
     "[5.2.6] Proteção contra queda de objetos (FOPS)",
     "[5.2.7] Cinto de segurança",
     "[5.2.8] Parecer"
    ],
    "secoesSugeridas": [
     "Laudo de Conformidade de Estruturas de Proteção (ROPS / FOPS)"
    ]
   },
   {
    "id": "maq-periodica",
    "nome": "Laudo de Inspeção Periódica de Manutenção e Segurança",
    "normaRef": "NR-11 · NR-18",
    "detalhe": "Avaliação técnica de motoniveladoras, rolos compactadores e tratores de esteira com emissão de plano de ação corretivo e ART.",
    "checklistSugerido": [
     "[5.3.1] Identificação e histórico",
     "[5.3.2] Motor e fluidos",
     "[5.3.3] Sistema de transmissão",
     "[5.3.4] Sistema hidráulico",
     "[5.3.5] Freios, direção e lâmina ou rolo",
     "[5.3.6] Sistema elétrico e baterias",
     "[5.3.7] Itens de segurança",
     "[5.3.8] Plano de ação corretivo"
    ],
    "secoesSugeridas": [
     "Laudo de Inspeção Periódica de Manutenção e Segurança"
    ]
   }
  ]
 },
 {
  "id": "munck-guindastes",
  "nome": "Caminhões munck e guindastes",
  "norma": "NR-11 · NBR 14768",
  "descricao": "Ensaio de carga com célula calibrada, estanqueidade hidráulica, tabela de carga e rigging.",
  "subtipos": [
   {
    "id": "munck-load-test",
    "nome": "Laudo de Teste de Carga (Load Test) Estático e Dinâmico",
    "normaRef": "ABNT NBR 14768 · NR-11",
    "detalhe": "Ensaio de içamento com peso padrão aferido, medição de deflexão da lança telescópica e estanqueidade de válvulas de sustentação.",
    "checklistSugerido": [
     "[6.1.1] Identificação e tabela de carga",
     "[6.1.2] Inspeção prévia ao ensaio",
     "[6.1.3] Pesos de ensaio",
     "[6.1.4] Condições do local",
     "[6.1.5] Montagem e estabilização",
     "[6.1.6] Ensaio estático",
     "[6.1.7] Ensaio dinâmico",
     "[6.1.8] Deflexão da lança",
     "[6.1.9] Válvulas de sustentação e cilindros",
     "[6.1.10] Inspeção pós-ensaio e registro"
    ],
    "secoesSugeridas": [
     "Laudo de Teste de Carga (Load Test) Estático e Dinâmico"
    ]
   },
   {
    "id": "munck-liberacao",
    "nome": "Laudo de Liberação e Conformidade NR-11 / NR-12",
    "normaRef": "NR-11 · NBR 8400",
    "detalhe": "Inspeção de sapatas estabilizadoras, grampos, cabos de aço, ganchos, moitões e comandos hidráulicos.",
    "checklistSugerido": [
     "[6.2.1] Sapatas e estabilizadores",
     "[6.2.2] Cabos de aço",
     "[6.2.3] Ganchos e trava de segurança",
     "[6.2.4] Moitões e polias",
     "[6.2.5] Grampos, manilhas e acessórios",
     "[6.2.6] Comandos hidráulicos",
     "[6.2.7] Dispositivos de segurança",
     "[6.2.8] Operador e documentação"
    ],
    "secoesSugeridas": [
     "Laudo de Liberação e Conformidade NR-11 / NR-12"
    ]
   },
   {
    "id": "munck-lmi-rigging",
    "nome": "Laudo de Aferição do Limitador de Momento de Carga (LMI) e Rigging",
    "normaRef": "ABNT NBR 16463",
    "detalhe": "Calibração de sensores de ângulo e momento de carga, emissão de tabela de carga oficial e validação de plano de içamento.",
    "checklistSugerido": [
     "[6.3.1] Instrumentos de aferição",
     "[6.3.2] Sensores de ângulo, comprimento e pressão",
     "[6.3.3] Limitador de momento (LMI)",
     "[6.3.4] Fim de curso de içamento",
     "[6.3.5] Indicadores de carga e raio",
     "[6.3.6] Tabela de carga oficial",
     "[6.3.7] Acessórios de rigging",
     "[6.3.8] Plano de içamento"
    ],
    "secoesSugeridas": [
     "Laudo de Aferição do Limitador de Momento de Carga (LMI) e Rigging"
    ]
   }
  ]
 },
 {
  "id": "pericia-veicular",
  "nome": "Perícia veicular e reclassificação de monta",
  "norma": "DETRAN · CONTRAN",
  "descricao": "Parecer técnico para desbloqueio de veículo sinistrado, análise estrutural e perícia forense.",
  "subtipos": [
   {
    "id": "veic-reclassificacao",
    "nome": "Laudo Pericial de Reclassificação de Monta Veicular",
    "normaRef": "Resolução CONTRAN 810/2020 · DETRAN-PE",
    "detalhe": "Inspeção e parecer técnico circunstanciado para reclassificação de Grande ou Média Monta para Pequena Monta junto ao DETRAN.",
    "checklistSugerido": [
     "[7.1.1] Identificação do veículo",
     "[7.1.2] Numerações (VIN, motor, vidros)",
     "[7.1.3] Documentos do sinistro",
     "[7.1.4] Estrutura e longarinas",
     "[7.1.5] Colunas, travessas e monobloco",
     "[7.1.6] Sistemas de segurança",
     "[7.1.7] Itens de segurança em geral",
     "[7.1.8] Peças substituídas",
     "[7.1.9] Comparação com o dano original",
     "[7.1.10] Parecer fundamentado"
    ],
    "secoesSugeridas": [
     "Laudo Pericial de Reclassificação de Monta Veicular"
    ]
   },
   {
    "id": "veic-sinistro-danos",
    "nome": "Laudo de Avaliação de Sinistro Veicular e Danos Estruturais",
    "normaRef": "ABNT NBR 14653-5",
    "detalhe": "Medição milimétrica de alinhamento de longarinas, monobloco, integridade de soldas de fábrica e colunas estruturais A/B/C.",
    "checklistSugerido": [
     "[7.2.1] Identificação e histórico",
     "[7.2.2] Inspeção visual geral",
     "[7.2.3] Medição da carroceria",
     "[7.2.4] Longarinas e monobloco",
     "[7.2.5] Soldas e pontos de fábrica",
     "[7.2.6] Colunas A, B e C",
     "[7.2.7] Suspensão, direção e rodas",
     "[7.2.8] Classificação do dano",
     "[7.2.9] Memória de medições"
    ],
    "secoesSugeridas": [
     "Laudo de Avaliação de Sinistro Veicular e Danos Estruturais"
    ]
   },
   {
    "id": "veic-causa-raiz",
    "nome": "Laudo de Avaliação de Sinistro Veicular e de Frota com Análise de Causa Raiz e Nexo Causal",
    "normaRef": "Engenharia Forense · CREA-PE",
    "detalhe": "Avaliação técnica de sinistros em veículos leves, pesados e frotas: levantamento de danos, compatibilidade com a dinâmica relatada, causa raiz e nexo causal, para seguradoras, frotistas e processos judiciais.",
    "checklistSugerido": [
     "[7.3.1] Escopo, objetivo e quesitos",
     "[7.3.2] Apólice, aviso de sinistro e regulação",
     "[7.3.3] Boletim de ocorrência e documentos do evento",
     "[7.3.4] Documentação do veículo (CRLV)",
     "[7.3.5] Chassi (VIN) e número do motor",
     "[7.3.6] Hodômetro, horímetro e identificação na frota",
     "[7.3.7] Implemento, carroceria e modificações",
     "[7.3.8] Recall e garantia",
     "[7.3.9] Segurança e liberação do local",
     "[7.3.10] Preservação das evidências e cadeia de custódia",
     "[7.3.11] Registro fotográfico sistemático",
     "[7.3.12] Levantamento de danos",
     "[7.3.13] Danos estruturais",
     "[7.3.14] Sistemas de segurança",
     "[7.3.15] Danos pré-existentes e desgaste",
     "[7.3.16] Descrição do evento e dinâmica relatada",
     "[7.3.17] Local do sinistro",
     "[7.3.18] Condutor",
     "[7.3.19] Carga transportada e limites de peso",
     "[7.3.20] Dados eletrônicos e registradores",
     "[7.3.21] Histórico de manutenção",
     "[7.3.22] Notas fiscais e laudos anteriores",
     "[7.3.23] Histórico de sinistros do veículo e da frota",
     "[7.3.24] Gestão da frota",
     "[7.3.25] Compatibilidade dos danos com a dinâmica",
     "[7.3.26] Modo de falha, quando houver quebra",
     "[7.3.27] Ensaios complementares",
     "[7.3.28] Levantamento e teste de hipóteses",
     "[7.3.29] Diagrama de Ishikawa",
     "[7.3.30] 5 Porquês ou Árvore de Falhas",
     "[7.3.31] Causa raiz e fatores contribuintes",
     "[7.3.32] Nexo causal",
     "[7.3.33] Responsabilidade técnica",
     "[7.3.34] Viabilidade de reparo",
     "[7.3.35] Recomendações à frota",
     "[7.3.36] Respostas aos quesitos",
     "[7.3.37] Conclusão, limitações e anexos"
    ],
    "secoesSugeridas": [
     "Laudo de Avaliação de Sinistro Veicular e de Frota com Análise de Causa Raiz e Nexo Causal"
    ]
   }
  ]
 },
 {
  "id": "integridade-implementos-frota",
  "nome": "Integridade Física e Operacional em Implementos de Frota",
  "norma": "Requisitos sanitários e de transporte aplicáveis ao serviço",
  "descricao": "Inspeção física, operacional e sanitária de implementos veiculares, incluindo tanques de transporte de água potável.",
  "subtipos": [
   {
    "id": "laudo-conformidade-sanitaria-caminhao-pipa",
    "nome": "Laudo Técnico de Conformidade Sanitária de Caminhão-Pipa",
    "normaRef": "Requisitos locais da Vigilância Sanitária · Segurança da atividade: NR-33 e NR-35, quando aplicáveis",
    "detalhe": "Vistoria visual e documental do tanque de 20 m³ para subsidiar laudo técnico com ART. Não inclui ensaio de espessura, teste hidrostático, análise laboratorial da água nem avaliação da bomba, motor ou parte mecânica do chassi. Confirmar as exigências sanitárias locais antes de citar normas no laudo.",
    "checklistSugerido": [
     "[S1] Entrada no interior do tanque: somente com PET, vigia externo, ventilação, medição de atmosfera (O₂ e gases), plano de resgate e equipe capacitada conforme NR-33; sem entrada, registrar inspeção pela boca de visita.",
     "[S2] Acesso à plataforma superior: verificar guarda-corpo, pontos de ancoragem e capacitação NR-35 antes de subir; marcar como não aplicável se não houver acesso.",
     "[S3] EPIs da equipe: capacete, botina antiderrapante, luvas e óculos; usar cinturão paraquedista e talabarte quando aplicável.",
     "[S4] Veículo imobilizado: rodas calçadas e motor desligado durante a vistoria.",
     "[S5] Método de inspeção interna registrado: indicar se houve entrada no tanque ou avaliação visual realizada somente pela boca de visita.",
     "[A1] Plaqueta do fabricante: metálica e legível, com fabricante, ano, número de série e capacidade nominal compatível com a capacidade do tanque.",
     "[A2] Documentos do veículo e do tanque: placa, chassi e número de série conferem com os dados registrados no laudo.",
     "[A3] Higienização e desinfecção: registro da última limpeza disponível, datado e dentro do prazo exigido pela Vigilância Sanitária local.",
     "[A4] Uso exclusivo para água potável: declaração do proprietário e ausência de indícios de transporte de outras cargas.",
     "[A5] Material e revestimento interno: ficha técnica ou especificação disponível para epóxi próprio para água potável ou aço inox.",
     "[A6] Cadastro ou licença sanitária do veículo: documento presente e válido, quando exigido pela Vigilância Sanitária local.",
     "[B1] Inscrição “ÁGUA POTÁVEL”: visível e legível nas laterais e na traseira do tanque.",
     "[B2] Costado e fundos externos: sem amassados relevantes, corrosão, trincas em soldas ou vazamentos aparentes.",
     "[B3] Cintas, suportes e fixação do tanque ao chassi: firmes, sem folgas, corrosão significativa ou trincas.",
     "[C1] Escada lateral: degraus firmes e antiderrapantes, sem corrosão que comprometa o acesso.",
     "[C2] Plataforma e guarda-corpo: completos e firmes, com piso antiderrapante.",
     "[C3] Pontos de ancoragem ou linha de vida: existentes e íntegros, quando aplicáveis ao acesso previsto.",
     "[D1] Boca de visita e tampa: abertura e fechamento sem esforço anormal, encaixe correto e sem empenamento.",
     "[D2] Borrachas de vedação: íntegras, sem ressecamento ou fissuras e de material adequado para contato com água potável.",
     "[D3] Lacre, trava ou cadeado: presente e funcional na boca de visita, quando previsto.",
     "[D4] Respiro superior: tela milimétrica íntegra, sem obstrução e protegida contra entrada de vetores.",
     "[D5] Bocal de enchimento: provido de tampa ou tampão, limpo e protegido contra poeira e contaminantes.",
     "[E1] Revestimento interno (costado, tampos e linha d’água): sem trincas, bolhas, descascamento, corrosão ou ferrugem; aspecto uniforme.",
     "[E2] Soldas e cordões internos: sem trincas, porosidade aparente ou pontos de corrosão.",
     "[E3] Quebra-ondas: bem fixados, sem deformações, com soldas íntegras e passagem de água na base.",
     "[E4] Fundo, inclinação e drenagem: configuração que permita esvaziamento, sem pontos evidentes de acúmulo de água.",
     "[E5] Limpeza interna: sem sedimentos, lodo, biofilme, odor anormal ou corpos estranhos.",
     "[E6] Acessórios internos (tubos e medidor de nível): íntegros, sem corrosão aparente e de material adequado.",
     "[F1] Tubulações, registros e válvulas de descarga: íntegros, sem corrosão relevante e com operação normal.",
     "[F2] Conexões e tampões das saídas: limpos, tampados e protegidos de contaminação externa.",
     "[F3] Estanqueidade visual: sem gotejamento em juntas, flanges e registros; registrar o método de verificação utilizado.",
     "[F4] Ponto de coleta de amostra: existente, limpo e funcional, quando previsto no equipamento."
    ],
    "secoesSugeridas": [
     "Segurança da vistoria",
     "A. Documentação e identificação",
     "B. Identificação externa e estrutura",
     "C. Acesso e plataforma superior",
     "D. Aberturas e proteção contra contaminação",
     "E. Interior do tanque",
     "F. Tubulações, válvulas e saídas"
    ]
   }
  ]
 },
 {
  "id": "playgrounds",
  "nome": "Laudo de playgrounds",
  "norma": "NBR 16071",
  "descricao": "Inspeção de brinquedos, pisos amortecedores, riscos de aprisionamento e fixações.",
  "subtipos": [
   {
    "id": "play-inspecao-geral",
    "nome": "Laudo Técnico de Inspeção de Playground (ABNT NBR 16071)",
    "normaRef": "ABNT NBR 16071 Partes 1 a 7",
    "detalhe": "Inspeção de balanços, escorregadores, gangorras, tirolesas e casinhas em condomínios, escolas e clubes.",
    "checklistSugerido": [
     "[8.1.1] Identificação do local e dos equipamentos",
     "[8.1.2] Placa de informações e manual",
     "[8.1.3] Estrutura e fundações",
     "[8.1.4] Balanços",
     "[8.1.5] Escorregadores",
     "[8.1.6] Gangorras, tirolesas e carrosséis",
     "[8.1.7] Parafusos, porcas e ferragens",
     "[8.1.8] Guarda-corpos e plataformas",
     "[8.1.9] Cercamento, portões e entorno",
     "[8.1.10] Manutenção e inspeção rotineira"
    ],
    "secoesSugeridas": [
     "Laudo Técnico de Inspeção de Playground (ABNT NBR 16071)"
    ]
   },
   {
    "id": "play-aprisionamento",
    "nome": "Laudo de Análise de Risco de Aprisionamento e Queda",
    "normaRef": "NBR 16071-2 · NBR 16071-3",
    "detalhe": "Medição de aberturas com sondas normatizadas para prevenção de aprisionamento de cabeça, pescoço, dedos e roupas.",
    "checklistSugerido": [
     "[8.2.1] Aberturas e vãos",
     "[8.2.2] Aprisionamento de dedos",
     "[8.2.3] Aprisionamento de roupas e cordões",
     "[8.2.4] Risco de queda",
     "[8.2.5] Proteções contra queda",
     "[8.2.6] Pontos de impacto e colisão",
     "[8.2.7] Superfícies quentes e cortantes",
     "[8.2.8] Classificação dos riscos"
    ],
    "secoesSugeridas": [
     "Laudo de Análise de Risco de Aprisionamento e Queda"
    ]
   },
   {
    "id": "play-piso-amortecedor",
    "nome": "Laudo de Piso Amortecedor e Ancoragens Estruturais",
    "normaRef": "NBR 16071-3 · NBR 16071-4",
    "detalhe": "Verificação da área de circulação, espessura e atenuação de impacto do piso (areia, borracha ou grama sintética) e ancoragens.",
    "checklistSugerido": [
     "[8.3.1] Área de circulação",
     "[8.3.2] Tipo de piso",
     "[8.3.3] Espessura do piso",
     "[8.3.4] Atenuação de impacto",
     "[8.3.5] Estado e conservação do piso",
     "[8.3.6] Drenagem do piso",
     "[8.3.7] Ancoragens e fundações",
     "[8.3.8] Parecer"
    ],
    "secoesSugeridas": [
     "Laudo de Piso Amortecedor e Ancoragens Estruturais"
    ]
   }
  ]
 },
 {
  "id": "pmoc-hvac",
  "nome": "PMOC e projetos de HVAC-R",
  "norma": "Lei 13.589 · NBR 16401",
  "descricao": "Elaboração de PMOC, projetos de climatização e refrigeração, laudos de qualidade do ar e acompanhamento de manutenção.",
  "subtipos": [
   {
    "id": "pmoc-plano-operacao",
    "nome": "Laudo e Plano de PMOC (Lei 13.589/2018 e Portaria 3.523/MS)",
    "normaRef": "Lei 13.589/2018 · RE 09/ANVISA",
    "detalhe": "Inventário completo de condicionadores de ar e chillers, definição de periodicidades de limpeza e rotinas de manutenção preventiva.",
    "checklistSugerido": [
     "[9.1.1] Identificação do estabelecimento e do responsável técnico",
     "[9.1.2] Inventário dos equipamentos",
     "[9.1.3] Enquadramento por capacidade",
     "[9.1.4] Ambientes atendidos",
     "[9.1.5] Periodicidade de manutenção",
     "[9.1.6] Limpeza de componentes",
     "[9.1.7] Controle de qualidade do ar",
     "[9.1.8] Registros e contratos",
     "[9.1.9] Plano de contingência"
    ],
    "secoesSugeridas": [
     "Laudo e Plano de PMOC (Lei 13.589/2018 e Portaria 3.523/MS)"
    ]
   },
   {
    "id": "pmoc-qualidade-ar",
    "nome": "Laudo de Inspeção Técnico-Sanitária e Qualidade do Ar Interior",
    "normaRef": "Resolução RE 09 ANVISA · NBR 16401",
    "detalhe": "Inspeção de filtros, bandejas de condensado, serpentinas e atestação da taxa de renovação de ar exterior com ART técnica.",
    "checklistSugerido": [
     "[9.2.1] Filtros de ar",
     "[9.2.2] Bandejas de condensado",
     "[9.2.3] Serpentinas e ventiladores",
     "[9.2.4] Dutos, grelhas e difusores",
     "[9.2.5] Tomada de ar exterior",
     "[9.2.6] Taxa de renovação de ar exterior",
     "[9.2.7] Parâmetros do ambiente",
     "[9.2.8] Coleta de amostras",
     "[9.2.9] Parecer técnico"
    ],
    "secoesSugeridas": [
     "Laudo de Inspeção Técnico-Sanitária e Qualidade do Ar Interior"
    ]
   },
   {
    "id": "pmoc-projeto-hvac",
    "nome": "Projetos de Climatização e Refrigeração (HVAC-R)",
    "normaRef": "ABNT NBR 16401 Partes 1, 2 e 3",
    "detalhe": "Cálculo de carga térmica psicrométrica, dimensionamento de dutos, grelhas e eficiência energética para indústrias e edifícios.",
    "checklistSugerido": [
     "Cálculo de carga térmica detalhado por ambiente",
     "Dimensionamento de rede de dutos de insuflamento e retorno",
     "Seleção de difusores, grelhas e perda de carga nos ramais",
     "Diagrama de fluxo de ar e balanço térmico de equipamentos",
     "Memorial descritivo e especificação de equipamentos"
    ],
    "secoesSugeridas": [
     "1. Premissas de Projeto e Cargas Térmicas Internas/Externas",
     "2. Memória de Cálculo Psicrométrico e Vazões de Ar",
     "3. Dimensionamento Dutos, Ventiladores e Tubulações de Gás",
     "4. Especificações dos Equipamentos Selecionados"
    ]
   }
  ]
 },
 {
  "id": "pcm-manutencao",
  "nome": "ART de manutenção e gestão PCM",
  "norma": "Lei 6.496 · CONFEA",
  "descricao": "Responsabilidade técnica formal, rotinas preditivas/preventivas e indicadores MTBF/MTTR.",
  "subtipos": [
   {
    "id": "pcm-art-responsabilidade",
    "nome": "Laudo com ART de Manutenção e Liberação de Operação",
    "normaRef": "Lei 6.496/77 · Resolução CONFEA",
    "detalhe": "Emissão de ART formal de cargo e função para empresas, indústrias, construtoras e frotas perante órgãos e clientes.",
    "checklistSugerido": [
     "Comprovação de vínculo e responsabilidade técnica pelo parque fabril",
     "Verificação de prontuários técnicos e livros de ocorrências",
     "Validação dos procedimentos operacionais padrão (POP) de manutenção",
     "Atestação de conformidade para auditorias de clientes e seguradoras",
     "Emissão e assinatura de ART no CREA-PE"
    ],
    "secoesSugeridas": [
     "1. Termo de Responsabilidade Técnica de Engenharia Mecânica",
     "2. Escopo do Parque de Máquinas e Equipamentos Cobertos",
     "3. Auditoria dos Procedimentos de Manutenção Existentes",
     "4. Certidão de Regularidade e ART Homologada"
    ]
   },
   {
    "id": "pcm-iso-55001",
    "nome": "Laudo de Diagnóstico de Maturidade em Gestão de Ativos (PCM / ISO 55001)",
    "normaRef": "ABNT NBR ISO 55001",
    "detalhe": "Estruturação de cronogramas PCM, mapeamento de criticidade de máquinas e controle de indicadores de confiabilidade MTBF e MTTR.",
    "checklistSugerido": [
     "Mapeamento de criticidade de ativos pela matriz ABC",
     "Controle de histórico de ordens de serviço corretivas e preventivas",
     "Monitoramento de indicadores: MTBF (tempo médio entre falhas)",
     "Monitoramento de indicadores: MTTR (tempo médio para reparo)",
     "Gestão de sobressalentes e peças críticas de reposição"
    ],
    "secoesSugeridas": [
     "1. Metodologia de Avaliação e Matriz de Criticidade",
     "2. Diagnóstico dos Indicadores de Desempenho e Confiabilidade",
     "3. Plano Estratégico de Manutenção Preventiva e Preditiva",
     "4. Recomendações para Redução de Paradas Não Programadas"
    ]
   },
   {
    "id": "pcm-geradores-utilidades",
    "nome": "Laudo de Conformidade de Grupos Geradores e Utilidades Industriais",
    "normaRef": "NR-10 · NR-12 · ABNT",
    "detalhe": "Vistoria mecânica em geradores diesel de emergência, compressores de ar e sistemas de bombeamento industrial.",
    "checklistSugerido": [
     "Inspeção do motor a combustão, bicos injetores e bomba de combustível",
     "Estanqueidade do tanque de óleo diesel e bacia de contenção",
     "Silenciador, tubulação de escapamento e isolamento térmico",
     "Funcionamento do quadro de transferência automática (QTA)",
     "Teste em carga simulada com medição de parâmetros de vibração"
    ],
    "secoesSugeridas": [
     "1. Especificação do Grupo Gerador / Sistema de Utilidades",
     "2. Inspeção do Trem de Força e Sistema de Abastecimento",
     "3. Ensaio de Partida Automática e Comportamento em Carga",
     "4. Parecer Conclusivo de Segurança e Confiabilidade Operacional"
    ]
   }
  ]
 },
 {
  "id": "nr13-vasos-compressores",
  "nome": "Inspeção de Vasos de Pressão e Compressores (NR-13)",
  "norma": "NR-13 · Portaria MTP 1.846/2022 · ASME VIII",
  "descricao": "Foco em reservatórios de ar comprimido, autoclaves, vasos de processo e cilindros sob pressão.",
  "subtipos": [
   {
    "id": "nr13-vp-enquadramento-pv",
    "nome": "Enquadramento Normativo (Cálculo P × V)",
    "normaRef": "NR-13 · Portaria MTP nº 1.846/2022",
    "detalhe": "Classificação do equipamento conforme a Portaria MTP nº 1.846/2022 (enquadrado ou não na NR-13).",
    "checklistSugerido": [
     "[10.1.1] Dados da placa e do prontuário",
     "[10.1.2] Fluido contido",
     "[10.1.3] Volume interno",
     "[10.1.4] Cálculo do produto P × V",
     "[10.1.5] Categoria do vaso",
     "[10.1.6] Exceções e isenções",
     "[10.1.7] Conclusão do enquadramento"
    ],
    "secoesSugeridas": [
     "Enquadramento Normativo (Cálculo P × V)"
    ]
   },
   {
    "id": "nr13-vp-inspecao-seguranca",
    "nome": "Inspeção de Segurança Inicial, Periódica e Extraordinária",
    "normaRef": "NR-13 · Exame Externo e Interno",
    "detalhe": "Exame externo e exame interno detalhado (checklist visual de casco, soldas, bases, pintura, corrosão e componentes).",
    "checklistSugerido": [
     "[10.2.1] Tipo e prazo da inspeção",
     "[10.2.2] Documentação",
     "[10.2.3] Exame externo: casco, tampos e soldas",
     "[10.2.4] Exame externo: bases, suportes e pintura",
     "[10.2.5] Exame interno",
     "[10.2.6] Bocais, conexões e boca de visita",
     "[10.2.7] Dispositivos de segurança e instrumentos",
     "[10.2.8] Instalação",
     "[10.2.9] Parecer e próxima inspeção"
    ],
    "secoesSugeridas": [
     "Inspeção de Segurança Inicial, Periódica e Extraordinária"
    ]
   },
   {
    "id": "nr13-vp-ultrassom-espessura",
    "nome": "Ensaio Não Destrutivo (END) — Medição de Espessura por Ultrassom",
    "normaRef": "ASME Sec. VIII · NR-13",
    "detalhe": "Mapeamento de pontos no costado e tampos com comparação à espessura mínima calculada (ASME Sec. VIII).",
    "checklistSugerido": [
     "[10.3.1] Medidor e calibração",
     "[10.3.2] Espessura mínima calculada",
     "[10.3.3] Plano de pontos",
     "[10.3.4] Preparação da superfície",
     "[10.3.5] Medições",
     "[10.3.6] Comparação com o mínimo",
     "[10.3.7] Taxa de corrosão e vida remanescente",
     "[10.3.8] Operador e relatório"
    ],
    "secoesSugeridas": [
     "Ensaio Não Destrutivo (END) — Medição de Espessura por Ultrassom"
    ]
   },
   {
    "id": "nr13-vp-boroscopia",
    "nome": "Inspeção Boroscópica Interna",
    "normaRef": "NR-13 · Endoscopia Industrial",
    "detalhe": "Avaliação visual interna via câmera endoscópica para vasos/compressores sem boca de visita.",
    "checklistSugerido": [
     "[10.4.1] Justificativa do método",
     "[10.4.2] Preparação",
     "[10.4.3] Equipamento",
     "[10.4.4] Percurso de inspeção",
     "[10.4.5] Registro de imagens",
     "[10.4.6] Defeitos encontrados",
     "[10.4.7] Limitações",
     "[10.4.8] Conclusão"
    ],
    "secoesSugeridas": [
     "Inspeção Boroscópica Interna"
    ]
   },
   {
    "id": "nr13-vp-teste-hidrostatico",
    "nome": "Teste Hidrostático / Teste de Estanqueidade",
    "normaRef": "NR-13 · ASME Sec. VIII (PMTA)",
    "detalhe": "Ensaio de resistência estrutural ou verificação de ausência de vazamentos sob PMTA (ou justificativa técnica de método alternativo).",
    "checklistSugerido": [
     "[10.5.1] Procedimento e justificativa",
     "[10.5.2] Pressão máxima de trabalho admissível (PMTA)",
     "[10.5.3] Instrumentos",
     "[10.5.4] Preparação",
     "[10.5.5] Segurança do ensaio",
     "[10.5.6] Pressurização",
     "[10.5.7] Tempo de manutenção e exame",
     "[10.5.8] Despressurização e restauração",
     "[10.5.9] Relatório"
    ],
    "secoesSugeridas": [
     "Teste Hidrostático / Teste de Estanqueidade"
    ]
   },
   {
    "id": "nr13-vp-calibracao-psv-manometro",
    "nome": "Aferição e Calibração de Dispositivos de Segurança",
    "normaRef": "NR-13 · RBC / INMETRO",
    "detalhe": "Calibração rastreável RBC/INMETRO de Válvulas de Segurança (PSV) e Manômetros, com emissão de certificado e lacre numerado.",
    "checklistSugerido": [
     "[10.6.1] Identificação dos dispositivos",
     "[10.6.2] Laboratório e rastreabilidade",
     "[10.6.3] Inspeção visual",
     "[10.6.4] PSV: pressão de abertura",
     "[10.6.5] PSV: estanqueidade",
     "[10.6.6] Manômetros",
     "[10.6.7] Lacre e identificação",
     "[10.6.8] Certificado"
    ],
    "secoesSugeridas": [
     "Aferição e Calibração de Dispositivos de Segurança"
    ]
   },
   {
    "id": "nr13-vp-prontuario-nr13",
    "nome": "Reconstituição ou Elaboração de Prontuário NR-13",
    "normaRef": "NR-13 · Memorial de Cálculo PMTA",
    "detalhe": "Memorial de cálculo (PMTA), caracterização técnica, partes vitais, desenhos esquemáticos e registro fotográfico.",
    "checklistSugerido": [
     "[10.7.1] Caracterização do vaso",
     "[10.7.2] Projeto e desenhos",
     "[10.7.3] Materiais e partes vitais",
     "[10.7.4] Memorial de cálculo da PMTA",
     "[10.7.5] Especificação dos dispositivos de segurança",
     "[10.7.6] Registro fotográfico",
     "[10.7.7] Documentos de fabricação disponíveis",
     "[10.7.8] Assinaturas"
    ],
    "secoesSugeridas": [
     "Reconstituição ou Elaboração de Prontuário NR-13"
    ]
   },
   {
    "id": "nr13-vp-plaqueta-identificacao",
    "nome": "Emissão e Atualização de Plaqueta de Identificação",
    "normaRef": "NR-13 · Identificação Metálica",
    "detalhe": "Confecção/fixação de placa metálica com categoria, PMTA, nº de série, fabricante e data de inspeção.",
    "checklistSugerido": [
     "[10.8.1] Dados do vaso",
     "[10.8.2] Material da plaqueta",
     "[10.8.3] Informações gravadas",
     "[10.8.4] Local de fixação",
     "[10.8.5] Fixação",
     "[10.8.6] Data da inspeção"
    ],
    "secoesSugeridas": [
     "Emissão e Atualização de Plaqueta de Identificação"
    ]
   },
   {
    "id": "nr13-vp-livro-seguranca",
    "nome": "Abertura e Registro de Livro de Segurança (Físico ou Digital)",
    "normaRef": "NR-13 · Registro de Segurança",
    "detalhe": "Registro formal das ocorrências, inspeções e recomendações técnicas.",
    "checklistSugerido": [
     "[10.9.1] Livro ou sistema",
     "[10.9.2] Termo de abertura",
     "[10.9.3] Histórico existente",
     "[10.9.4] Registro de inspeções",
     "[10.9.5] Registro de ocorrências",
     "[10.9.6] Recomendações técnicas",
     "[10.9.7] Disponibilidade"
    ],
    "secoesSugeridas": [
     "Abertura e Registro de Livro de Segurança (Físico ou Digital)"
    ]
   },
   {
    "id": "nr13-vp-relatorio-art",
    "nome": "Emissão de Relatório de Inspeção NR-13 + ART",
    "normaRef": "NR-13 · CREA-PE",
    "detalhe": "Parecer conclusivo (Aprovado, Aprovado com Ressalvas ou Reprovado) e Plano de Ação.",
    "checklistSugerido": [
     "[10.10.1] Identificação e escopo",
     "[10.10.2] Documentação analisada",
     "[10.10.3] Exames e ensaios realizados",
     "[10.10.4] Não conformidades",
     "[10.10.5] Parecer conclusivo",
     "[10.10.6] Plano de ação",
     "[10.10.7] Próxima inspeção",
     "[10.10.8] Assinatura e ART"
    ],
    "secoesSugeridas": [
     "Emissão de Relatório de Inspeção NR-13 + ART"
    ]
   }
  ]
 },
 {
  "id": "nr13-caldeiras",
  "nome": "Inspeção de Caldeiras a Vapor (NR-13)",
  "norma": "NR-13 · Caldeiras a Vapor · RBC/INMETRO",
  "descricao": "Foco em geradores de vapor aquatubulares, flamotubulares e elétricos.",
  "subtipos": [
   {
    "id": "nr13-cald-periodica",
    "nome": "Inspeção de Segurança Periódica (Exame Interno e Externo)",
    "normaRef": "NR-13 · Caldeiras a Vapor",
    "detalhe": "Avaliação de fornalha, espelhos, feixe tubular, refratários, isolamento térmico e estrutura.",
    "checklistSugerido": [
     "[11.1.1] Documentação",
     "[11.1.2] Exame externo: casco, tubulações e isolamento",
     "[11.1.3] Fornalha",
     "[11.1.4] Espelhos e feixe tubular",
     "[11.1.5] Refratários",
     "[11.1.6] Câmaras de água e vapor",
     "[11.1.7] Estrutura, suportes e base",
     "[11.1.8] Chaminé, ventilação e casa de caldeira",
     "[11.1.9] Parecer e próxima inspeção"
    ],
    "secoesSugeridas": [
     "Inspeção de Segurança Periódica (Exame Interno e Externo)"
    ]
   },
   {
    "id": "nr13-cald-controle-intertravamento",
    "nome": "Verificação de Sistemas de Controle e Intertravamento",
    "normaRef": "NR-13 · Segurança Operacional",
    "detalhe": "Testes funcionais de pressostatos, indicadores de nível d'água, válvulas de descarga de fundo e bloqueio de combustível.",
    "checklistSugerido": [
     "[11.2.1] Pressostatos",
     "[11.2.2] Indicadores de nível d'água",
     "[11.2.3] Controle e alarme de nível baixo",
     "[11.2.4] Válvulas de descarga de fundo",
     "[11.2.5] Bloqueio de combustível",
     "[11.2.6] Válvulas de segurança",
     "[11.2.7] Manômetros e termômetros",
     "[11.2.8] Painel de comando e parada de emergência",
     "[11.2.9] Registro dos testes funcionais"
    ],
    "secoesSugeridas": [
     "Verificação de Sistemas de Controle e Intertravamento"
    ]
   },
   {
    "id": "nr13-cald-end",
    "nome": "Ensaios Não Destrutivos (END) em Caldeiras",
    "normaRef": "NR-13 · ASME · Ultrassom / LP / PM",
    "detalhe": "Ultrassom de espessura, líquido penetrante (LP) ou partículas magnéticas em soldas críticas.",
    "checklistSugerido": [
     "[11.3.1] Plano de ensaios",
     "[11.3.2] Qualificação do inspetor",
     "[11.3.3] Ultrassom de espessura",
     "[11.3.4] Líquido penetrante (LP)",
     "[11.3.5] Partículas magnéticas (PM)",
     "[11.3.6] Soldas críticas",
     "[11.3.7] Avaliação das indicações",
     "[11.3.8] Relatório de ensaio"
    ],
    "secoesSugeridas": [
     "Ensaios Não Destrutivos (END) em Caldeiras"
    ]
   },
   {
    "id": "nr13-cald-calibracao-psv",
    "nome": "Calibração de Manômetros e Válvulas de Segurança (PSV)",
    "normaRef": "NR-13 · RBC / INMETRO",
    "detalhe": "Ensaio de bancada ou em operação com lacre e certificado RBC/INMETRO.",
    "checklistSugerido": [
     "[11.4.1] Identificação",
     "[11.4.2] Laboratório e padrões",
     "[11.4.3] Local do ensaio",
     "[11.4.4] PSV: pressão de abertura e fechamento",
     "[11.4.5] Manômetros",
     "[11.4.6] Lacre numerado",
     "[11.4.7] Certificado"
    ],
    "secoesSugeridas": [
     "Calibração de Manômetros e Válvulas de Segurança (PSV)"
    ]
   },
   {
    "id": "nr13-cald-auditoria-documental",
    "nome": "Auditoria Documental e Operacional NR-13",
    "normaRef": "NR-13 · Documentação & Operação",
    "detalhe": "Verificação de Prontuário, Registro de Segurança, Projeto de Instalação, Plano de Manutenção e Certificado de Qualificação do Operador.",
    "checklistSugerido": [
     "[11.5.1] Prontuário",
     "[11.5.2] Registro de segurança",
     "[11.5.3] Projeto de instalação",
     "[11.5.4] Plano de manutenção",
     "[11.5.5] Operadores",
     "[11.5.6] Procedimentos operacionais",
     "[11.5.7] Qualidade da água de alimentação",
     "[11.5.8] Conformidade da operação real"
    ],
    "secoesSugeridas": [
     "Auditoria Documental e Operacional NR-13"
    ]
   },
   {
    "id": "nr13-cald-laudo-integridade-art",
    "nome": "Emissão de Laudo Técnico de Integridade / Inspeção + ART",
    "normaRef": "NR-13 · CREA-PE",
    "detalhe": "Relatório completo com prazos para próximas inspeções e plano de adequação.",
    "checklistSugerido": [
     "[11.6.1] Escopo e limitações",
     "[11.6.2] Resultados consolidados",
     "[11.6.3] Não conformidades",
     "[11.6.4] Parecer de integridade",
     "[11.6.5] Prazos de próximas inspeções",
     "[11.6.6] Plano de adequação",
     "[11.6.7] Assinatura e ART"
    ],
    "secoesSugeridas": [
     "Emissão de Laudo Técnico de Integridade / Inspeção + ART"
    ]
   }
  ]
 },
 {
  "id": "gas-combustivel-glp-gn",
  "nome": "Inspeção de Centrais e Redes de Gás Combustível (GLP / GN)",
  "norma": "NBR 15514 · NBR 13523 · NBR 15526 · NR-26",
  "descricao": "Foco em abrigos de cilindros (P-13, P-45, P-190), tanques estacionários, tubulações e pontos de consumo (cozinhas, laboratórios, aquecedores).",
  "subtipos": [
   {
    "id": "gas-abrigos-centrais-glp",
    "nome": "Inspeção Técnica de Abrigos e Centrais de GLP",
    "normaRef": "ABNT NBR 15514 · NBR 13523",
    "detalhe": "Verificação estrutural, ventilação (venezianas), afastamentos mínimos de segurança, piso, cobertura e acessos (ABNT NBR 15514 e NBR 13523).",
    "checklistSugerido": [
     "[12.1.1] Localização e afastamentos",
     "[12.1.2] Estrutura do abrigo",
     "[12.1.3] Ventilação",
     "[12.1.4] Acessos e portas",
     "[12.1.5] Cilindros ou tanque",
     "[12.1.6] Reguladores e conexões",
     "[12.1.7] Extintores",
     "[12.1.8] Instalação elétrica",
     "[12.1.9] Limpeza e organização"
    ],
    "secoesSugeridas": [
     "Inspeção Técnica de Abrigos e Centrais de GLP"
    ]
   },
   {
    "id": "gas-teste-estanqueidade",
    "nome": "Teste de Estanqueidade em Redes e Tubulações de Gás",
    "normaRef": "ABNT NBR 13419 · NBR 15526",
    "detalhe": "Ensaio pneumático com nitrogênio (N₂) seco ou ar comprimido a 1,5 × P_operação, monitoramento de ΔP = 0 por tempo normativo (ABNT NBR 13419 / NBR 15526) com manômetro calibrado.",
    "checklistSugerido": [
     "[12.2.1] Escopo e trecho ensaiado",
     "[12.2.2] Procedimento e pressão de ensaio",
     "[12.2.3] Fluido de ensaio",
     "[12.2.4] Instrumentos",
     "[12.2.5] Preparação",
     "[12.2.6] Pressurização e estabilização",
     "[12.2.7] Monitoramento da pressão",
     "[12.2.8] Verificação de vazamento por solução",
     "[12.2.9] Resultado e despressurização"
    ],
    "secoesSugeridas": [
     "Teste de Estanqueidade em Redes e Tubulações de Gás"
    ]
   },
   {
    "id": "gas-rastreamento-lel",
    "nome": "Rastreamento de Vazamentos com Detector de Gases (LEL)",
    "normaRef": "Detector LEL · Segurança GLP/GN",
    "detalhe": "Medição pontual em conexões, válvulas, registros, reguladores, fogões, fornos e bicos de Bunsen.",
    "checklistSugerido": [
     "[12.3.1] Detector",
     "[12.3.2] Ambiente",
     "[12.3.3] Conexões e registros",
     "[12.3.4] Válvulas e reguladores",
     "[12.3.5] Fogões, fornos e bicos de Bunsen",
     "[12.3.6] Pontos baixos e espaços fechados",
     "[12.3.7] Registro das leituras",
     "[12.3.8] Ação em caso de vazamento"
    ],
    "secoesSugeridas": [
     "Rastreamento de Vazamentos com Detector de Gases (LEL)"
    ]
   },
   {
    "id": "gas-auditoria-componentes",
    "nome": "Auditoria de Validade e Conformidade de Componentes",
    "normaRef": "ABNT · INMETRO · Reteste",
    "detalhe": "Levantamento de datas de fabricação/vencimento de reguladores de pressão, mangueiras flexíveis homologadas e reteste hidrostático de cilindros.",
    "checklistSugerido": [
     "[12.4.1] Reguladores de pressão",
     "[12.4.2] Mangueiras flexíveis",
     "[12.4.3] Cilindros: reteste",
     "[12.4.4] Cilindros: identificação",
     "[12.4.5] Válvulas e conexões",
     "[12.4.6] Registro dos componentes",
     "[12.4.7] Substituições necessárias"
    ],
    "secoesSugeridas": [
     "Auditoria de Validade e Conformidade de Componentes"
    ]
   },
   {
    "id": "gas-sinalizacao-seguranca",
    "nome": "Inspeção de Sinalização de Segurança",
    "normaRef": "NR-26 · NBR 15514",
    "detalhe": "Verificação de placas obrigatórias (\"Perigo - Inflamável\", \"Proibido Chama/Faísca\", identificação de capacidade e fornecedor conforme NR-26).",
    "checklistSugerido": [
     "[12.5.1] \"Perigo – Inflamável\"",
     "[12.5.2] \"Proibido chama ou faísca\"",
     "[12.5.3] Identificação de capacidade",
     "[12.5.4] Identificação do fornecedor",
     "[12.5.5] Telefones de emergência",
     "[12.5.6] Identificação das tubulações",
     "[12.5.7] Conservação"
    ],
    "secoesSugeridas": [
     "Inspeção de Sinalização de Segurança"
    ]
   },
   {
    "id": "gas-laudo-estanqueidade-art",
    "nome": "Emissão de Laudo de Estanqueidade + Relatório Preventivo + ART",
    "normaRef": "NBR 15526 · CREA-PE",
    "detalhe": "Documento técnico conclusivo por abrigo e ponto de consumo com registro fotográfico (P1/P2 e LEL) e Plano de Ação.",
    "checklistSugerido": [
     "[12.6.1] Identificação por abrigo e ponto",
     "[12.6.2] Resultado do teste de estanqueidade",
     "[12.6.3] Resultado do rastreamento (LEL)",
     "[12.6.4] Registro fotográfico",
     "[12.6.5] Não conformidades",
     "[12.6.6] Plano de ação",
     "[12.6.7] Parecer e validade",
     "[12.6.8] Assinatura e ART"
    ],
    "secoesSugeridas": [
     "Emissão de Laudo de Estanqueidade + Relatório Preventivo + ART"
    ]
   }
  ]
 },
 {
  "id": "nr13-tubulacoes-tanques",
  "nome": "Inspeção de Tubulações e Tanques Metálicos (NR-13)",
  "norma": "NR-13 · ASME B31.3 · API 653",
  "descricao": "Foco em linhas industriais de vapor, ar comprimido, gases, fluidos térmicos e tanques de armazenamento não enterrados.",
  "subtipos": [
   {
    "id": "nr13-tub-cadastramento",
    "nome": "Cadastramento e Enquadramento de Tubulações (NR-13)",
    "normaRef": "NR-13 · Fluido Classe A ou B",
    "detalhe": "Classificação por classe de fluido (A ou B), pressão e diâmetro.",
    "checklistSugerido": [
     "[13.1.1] Linhas levantadas",
     "[13.1.2] Fluido",
     "[13.1.3] Pressão e temperatura de operação",
     "[13.1.4] Diâmetro e especificação",
     "[13.1.5] Critério de enquadramento",
     "[13.1.6] Resultado",
     "[13.1.7] Identificação em campo"
    ],
    "secoesSugeridas": [
     "Cadastramento e Enquadramento de Tubulações (NR-13)"
    ]
   },
   {
    "id": "nr13-tub-fluxograma-isometrico",
    "nome": "Elaboração de Fluxograma de Engenharia e Isométricos",
    "normaRef": "NR-13 · Engenharia de Tubulações",
    "detalhe": "Levantamento em campo e desenho técnico da rede com identificação de válvulas e pontos de medição.",
    "checklistSugerido": [
     "[13.2.1] Levantamento em campo",
     "[13.2.2] Equipamentos e conexões",
     "[13.2.3] Válvulas e acessórios",
     "[13.2.4] Pontos de medição",
     "[13.2.5] Isométricos",
     "[13.2.6] Dispositivos de segurança e alívio",
     "[13.2.7] Conferência"
    ],
    "secoesSugeridas": [
     "Elaboração de Fluxograma de Engenharia e Isométricos"
    ]
   },
   {
    "id": "nr13-tub-inspecao-espessura",
    "nome": "Inspeção Visual e Medição de Espessura em Linhas",
    "normaRef": "NR-13 · Ultrassom · CSI",
    "detalhe": "Avaliação de suportes, juntas de expansão, corrosão sob isolamento (CSI) e pontos críticos de desgaste.",
    "checklistSugerido": [
     "[13.3.1] Suportes e apoios",
     "[13.3.2] Juntas de expansão",
     "[13.3.3] Corrosão externa",
     "[13.3.4] Corrosão sob isolamento (CSI)",
     "[13.3.5] Vazamentos e flanges",
     "[13.3.6] Pontos críticos",
     "[13.3.7] Medição de espessura",
     "[13.3.8] Resultado"
    ],
    "secoesSugeridas": [
     "Inspeção Visual e Medição de Espessura em Linhas"
    ]
   },
   {
    "id": "nr13-tanques-metalicos",
    "nome": "Inspeção de Tanques Metálicos de Armazenamento",
    "normaRef": "NR-13 · API 653 · NBR 17505",
    "detalhe": "Avaliação de costado, teto, fundo, bacia de contenção, respiros e dispositivos de alívio.",
    "checklistSugerido": [
     "[13.4.1] Identificação e documentos",
     "[13.4.2] Costado",
     "[13.4.3] Teto",
     "[13.4.4] Fundo e chapas de fundo",
     "[13.4.5] Fundação e anel",
     "[13.4.6] Bacia de contenção",
     "[13.4.7] Respiros e dispositivos de alívio",
     "[13.4.8] Escadas, plataformas e guarda-corpos",
     "[13.4.9] Aterramento, tubulações e válvulas"
    ],
    "secoesSugeridas": [
     "Inspeção de Tanques Metálicos de Armazenamento"
    ]
   },
   {
    "id": "nr13-tub-plano-inspecao-art",
    "nome": "Plano de Inspeção e Manutenção de Tubulações + ART",
    "normaRef": "NR-13 · CREA-PE",
    "detalhe": "Definição de periodicidade de monitoramento e emissão de laudo conclusivo.",
    "checklistSugerido": [
     "[13.5.1] Inventário e criticidade",
     "[13.5.2] Mecanismos de dano",
     "[13.5.3] Métodos de inspeção",
     "[13.5.4] Periodicidade",
     "[13.5.5] Manutenção preventiva",
     "[13.5.6] Critérios de aceitação",
     "[13.5.7] Laudo conclusivo e assinatura"
    ],
    "secoesSugeridas": [
     "Plano de Inspeção e Manutenção de Tubulações + ART"
    ]
   }
  ]
 },
 {
  "id": "engenharia-documental-auditoria",
  "nome": "Engenharia Documental, Auditoria e Gestão de Conformidade",
  "norma": "NR-13 · ABNT NBR · CBM · MTE",
  "descricao": "Foco em consultoria técnica, validação remota/presencial de terceiros e gestão de prazos.",
  "subtipos": [
   {
    "id": "doc-auditoria-terceiros",
    "nome": "Auditoria Técnica de Laudos de Terceiros",
    "normaRef": "NR-13 · Auditoria Normativa",
    "detalhe": "Revisão normativa de relatórios, certificados de calibração e evidências fotográficas executadas por equipes parceiras.",
    "checklistSugerido": [
     "Conferência de escopo mínimo exigido pela NR-13 e normas ABNT/ASME aplicáveis",
     "Validação da rastreabilidade RBC/INMETRO e validade dos certificados de calibração anexos",
     "Análise crítica das medições de espessura, memória de cálculo PMTA e coerência dos dados",
     "Auditoria de consistência das evidências fotográficas, datas, lacres e plaquetas",
     "Verificação de emissão e regularidade da ART junto ao CREA correspondente"
    ],
    "secoesSugeridas": [
     "1. Identificação dos Documentos e Equipes Terceiras Auditadas",
     "2. Critérios de Revisão Normativa e Técnica Aplicados",
     "3. Lista de Inconsistências, Lacunas Documentais e Pontos Validados",
     "4. Parecer de Homologação ou Solicitação de Retificação Técnica"
    ]
   },
   {
    "id": "doc-plano-acao-adequacao",
    "nome": "Elaboração de Plano de Ação e Adequação (NR-13 / NBR)",
    "normaRef": "NR-13 · ABNT NBR · Matriz de Risco",
    "detalhe": "Matriz de risco com priorização (Alta/Crítica, Média, Baixa) e prazos legais para correção de Não Conformidades.",
    "checklistSugerido": [
     "Consolidação de todas as Não Conformidades (NCs) levantadas nas inspeções de campo",
     "Classificação por Matriz de Risco: Alta/Crítica (risco grave e iminente), Média e Baixa",
     "Definição da ação corretiva recomendada, responsável técnico e recursos necessários",
     "Estabelecimento de prazos legais e metas escalonadas de atendimento normativo",
     "Planilha de acompanhamento de evidências de fechamento (Antes × Depois)"
    ],
    "secoesSugeridas": [
     "1. Diagnóstico Consolidado das Não Conformidades",
     "2. Metodologia de Priorização (Criticidade Alta/Crítica, Média e Baixa)",
     "3. Matriz 5W2H de Adequações Técnicas e Prazos Legais",
     "4. Protocolo de Validação e Encerramento das Pendências"
    ]
   },
   {
    "id": "doc-consultoria-cbm-mte",
    "nome": "Consultoria para Adequação de Instalações (Pré-Vistoria CBM / MTE)",
    "normaRef": "CBM / AVCB · MTE",
    "detalhe": "Acompanhamento técnico para obtenção de AVCB (Corpo de Bombeiros) ou atendimento a notificações do Ministério do Trabalho.",
    "checklistSugerido": [
     "Análise de autos de infração, termos de notificação do MTE ou exigências do Corpo de Bombeiros",
     "Pré-vistoria técnica in loco simulando os critérios rigorosos dos órgãos fiscalizadores",
     "Orientação executiva sobre centrais de GLP/GN, vasos sob pressão, máquinas e sinalização",
     "Organização do dossiê técnico completo (laudos, testes de estanqueidade, ARTs e certificados)",
     "Acompanhamento técnico de campo durante a vistoria oficial ou protocolo de defesa técnica"
    ],
    "secoesSugeridas": [
     "1. Análise das Exigências / Notificações (CBMPE / MTE)",
     "2. Relatório de Pré-Vistoria Técnica e Gap Analysis das Instalações",
     "3. Dossiê de Documentos, Laudos e ARTs Exigidos para Protocolo",
     "4. Parecer de Prontidão para Vistoria Oficial / AVCB"
    ]
   },
   {
    "id": "doc-cronograma-vencimentos",
    "nome": "Gestão de Cronograma Anual de Vencimentos",
    "normaRef": "NR-13 · Controle Preventivo",
    "detalhe": "Controle preventivo de validade de exames externos/internos, calibrações de PSV/manômetros e testes de estanqueidade.",
    "checklistSugerido": [
     "Inventário mestre de todos os ativos submetidos a inspeções periódicas obrigatórias",
     "Mapeamento das datas de vencimento de exames externos, internos e testes de estanqueidade",
     "Controle de periodicidade de calibração de PSVs, manômetros, pressostatos e detectores",
     "Programação anual escalonada para evitar paradas não planejadas e autuações",
     "Sistema de alertas preventivos (90, 60 e 30 dias antes do vencimento)"
    ],
    "secoesSugeridas": [
     "1. Inventário Consolidado de Ativos e Obrigações Normativas",
     "2. Calendário Anual de Exames NR-13, Calibrações e Estanqueidade",
     "3. Matriz de Alertas Preventivos e Planejamento de Paradas",
     "4. Indicadores de Conformidade e Aderência ao Cronograma"
    ]
   }
  ]
 }
];
