// ===== CONFIGURAÇÃO =====
// 1) Cria um projeto grátis em https://console.firebase.google.com
// 2) Build > Realtime Database > Criar base de dados
// 3) Cola o URL abaixo (ex.: "https://the-boys-awards-default-rtdb.firebaseio.com")
// 4) Em "Regras", cola o conteúdo de database.rules.json
// Se ficar vazio, o site corre em MODO DEMO (votos só neste navegador).
window.CONFIG = {
  DB_URL: "",
  // SHA-256 do código do administrador (o código nunca aparece em texto no site)
  ADMIN_HASH: "90715162e2625fb837452549393c319ecd0f23778450d8b51d5ce594914b28d0"
};

window.CANDIDATES = [
  "Adriano", "Asser Tinany", "Carlos United", "Jovany", "Basilio Programador",
  "Leonel Costa", "Elizandro Gonçalves", "Manuel Ngindu", "Matheus Augusto",
  "Nelson Marques", "José Gil", "Job Mariano", "Eugénio Baby", "Moisés Ernesto"
];

window.GROUPS = [
  { t: "Personalidade e comportamento", c: ["O mais engraçado do grupo", "O mais dramático", "O mais convencido", "O mais teimoso", "O mais inocente (ou finge ser)", "O mais sensato"] },
  { t: "WhatsApp e convivência", c: ["O mais desaparecido", "O que visualiza e não responde", "O mais ativo no grupo", "O rei dos áudios", "O maior criador de debates", "O que manda mais memes", "O mais provável de abandonar o grupo"] },
  { t: "Amor e relacionamentos", c: ["O mais emocionado", "O maior conquistador", "O mais solteiro por opção (supostamente)", "O mais iludido", "O que mais sofre por amor", "O maior conselheiro amoroso (mas não aplica)", "O mais provável de casar primeiro", "O mais provável de voltar para a ex", "O mais romântico", "O maior especialista em desculpas amorosas"] },
  { t: "Categorias cómicas 😂", c: ["Prémio NPC do Ano", "Prémio Cérebro em Manutenção", "Prémio Sem Salvação", "Prémio Duas Personalidades", "Prémio CEO do Caos", "Prémio Ghost do Ano", "Prémio Vergonha Nacional", "Prémio Pinóquio de Ouro", "Prémio Maior Decepção", "Prémio Sem Noção", "Prémio Herói sem Capa", "Prémio Sem Futuro, Mas com Potencial", "Prémio Lenda da Desgraça"] },
  { t: "Prémios especiais 🏆", c: ["Revelação do Ano", "Homem do Ano", "Maior Evolução Pessoal", "Melhor Personalidade", "Lenda do Grupo", "O Homem Mais Influente do Grupo"] }
];
