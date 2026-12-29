/**
 * FÁBRICA DE DONOS — recebe o formulário de contratação e salva no Google Drive.
 *
 * Cole este código em script.google.com, na conta da empresa.
 * O passo a passo está no fim deste arquivo.
 *
 * A pasta do Drive já está configurada e a planilha de controle é criada sozinha.
 * Não escreva senha, chave nem dado pessoal neste arquivo: ele vai para o GitHub.
 */

// ===================== CONFIGURAÇÃO ========================

// ID da pasta principal do Drive, onde nasce uma subpasta por cliente.
// É o final do endereço: https://drive.google.com/drive/folders/ID_DA_PASTA
const PASTA_PRINCIPAL_ID = '1FWplAPP3V5NIrLYnSSM9OhZW33jAXgPX';

// ID da planilha de controle. PODE DEIXAR VAZIO: na primeira execução o script
// cria a planilha dentro da pasta acima e passa a usar sempre a mesma.
// Só preencha se quiser usar outra planilha que já exista.
const PLANILHA_ID = '';
const NOME_DA_PLANILHA = 'Controle de formulários — Fábrica de Donos';

// E-mail da empresa que recebe o aviso de formulário novo.
const EMAIL_AVISO = 'fabricadedonos.oficial@gmail.com';

// ================== AJUSTES (já prontos) ===================

const FUSO = 'America/Fortaleza';
const NOME_DA_ABA = 'Contratações';
const MB = 1024 * 1024;
const LIMITE_IMAGEM_PDF = 10 * MB;  // por arquivo
const LIMITE_VIDEO = 25 * MB;       // por arquivo
const LIMITE_TOTAL = 30 * MB;       // soma de todos os arquivos
const MAXIMO_DE_ARQUIVOS = 15;
const TEMPO_MINIMO_MS = 20 * 1000;  // menos que isso é tratado como robô
const ENVIOS_POR_DIA = 50;          // trava contra enxurrada de envios falsos

const CLAUSULAS = [
  'Entrega', 'Ajustes por 3 meses', 'Direitos autorais e aprovação', 'LGPD',
  'Pagamento', 'Aceite e correções', 'Domínio e acessos', 'Propriedade e portfólio',
  'Cancelamento', 'Escopo e resultado', 'Canais oficiais e foro'
];

// [nome do campo na página, título no PDF, obrigatório?]
const SECOES = [
  ['1. Empresa', [
    ['razao_social', 'Razão social ou nome completo', true],
    ['cnpj', 'CNPJ ou CPF', true],
    ['cidade', 'Cidade e região atendida', true],
    ['endereco', 'Endereço para mostrar na página', false]
  ]],
  ['2. Responsável pela contratação', [
    ['rep_nome', 'Nome completo', true],
    ['rep_tel', 'WhatsApp do representante', true],
    ['rep_email', 'E-mail do representante', true],
    ['rep_cargo', 'Cargo', false]
  ]],
  ['3. Serviço contratado', [
    ['servico', 'Serviço', true],
    ['valor', 'Valor aprovado em orçamento', true],
    ['dominio', 'Domínio', false],
    ['dominio_nome', 'Nome do domínio', false],
    ['manutencao', 'Manutenção depois dos 3 meses', false]
  ]],
  ['5. Sua empresa na página', [
    ['nome_pagina', 'Nome como deve aparecer', true],
    ['secoes', 'O que mostrar na página', false],
    ['servicos', 'Serviços ou produtos principais', true],
    ['horario', 'Horário de atendimento', false]
  ]],
  ['6. Contatos e redes sociais', [
    ['whats_pagina', 'WhatsApp que recebe clientes', true],
    ['redes', 'Redes sociais e e-mail para divulgar', false]
  ]],
  ['7. Oferta e diferenciais', [
    ['diferenciais', 'Diferenciais e benefícios', false],
    ['headline', 'Promessa principal', false],
    ['preco', 'Mostrar preço na página?', false],
    ['precos', 'Preços e condições', false]
  ]],
  ['8. Visual da página', [
    ['estilo', 'Estilo desejado', false],
    ['cores_referencias', 'Cores da marca e referências', false]
  ]],
  ['9. Confiança e dúvidas', [
    ['provas', 'Provas', false],
    ['depoimentos', 'Depoimentos e números', false],
    ['faq', 'Dúvidas mais comuns', false]
  ]],
  ['10. Botão principal e confirmação', [
    ['cta', 'Ação principal da página', true],
    ['obs', 'Observações finais', false]
  ]]
];

// ===================== RECEBE O ENVIO ======================

function doPost(e) {
  let dados;
  try {
    dados = JSON.parse(e.postData.contents);
  } catch (erro) {
    return responder_({ ok: false, mensagem: 'Envio inválido.' });
  }
  if (!dados || typeof dados !== 'object') return responder_({ ok: false, mensagem: 'Envio inválido.' });

  // Anti-spam: descarta em silêncio, sem criar pasta. O robô recebe "ok".
  if (dados.honeypot || !(Number(dados.tempoMs) >= TEMPO_MINIMO_MS)) return responder_({ ok: true });

  const campos = lerCampos_(dados.campos);
  const problema = validarCampos_(campos) || validarArquivos_(dados.arquivos);
  if (problema) return responder_({ ok: false, mensagem: problema });

  // Se a pessoa reenviar as mesmas respostas, não cria pasta duplicada.
  const cache = CacheService.getScriptCache();
  const chave = 'envio_' + String(dados.envioId || '').replace(/[^\w-]/g, '').slice(0, 60);
  if (chave === 'envio_') return responder_({ ok: false, mensagem: 'Envio inválido.' });

  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return responder_({ ok: false, mensagem: 'Muitos envios ao mesmo tempo. Tente de novo em um minuto.' });
  try {
    const situacao = cache.get(chave);
    if (situacao === 'ok') return responder_({ ok: true });
    if (situacao) return responder_({ ok: false, mensagem: 'Seu envio anterior ainda está sendo salvo. Aguarde um minuto e tente de novo.' });
    if (!contarEnvioDoDia_()) return responder_({ ok: false, mensagem: 'O limite de envios de hoje foi atingido.' });
    cache.put(chave, 'salvando', 360);
  } finally {
    trava.releaseLock();
  }

  try {
    salvar_(campos, dados.arquivos || []);
    cache.put(chave, 'ok', 21600);
    return responder_({ ok: true });
  } catch (erro) {
    cache.remove(chave);
    console.error('Falha ao salvar: ' + (erro && erro.stack || erro));
    return responder_({ ok: false, mensagem: 'Não foi possível salvar o formulário agora.' });
  }
}

// Abrir a URL no navegador mostra só este aviso. Serve para conferir a publicação.
function doGet() {
  return ContentService.createTextOutput('Recebimento de formulários ativo.');
}

// ======================= VALIDAÇÃO =========================

// Aproveita só os campos conhecidos; qualquer outro é ignorado.
function lerCampos_(recebidos) {
  const campos = {};
  const nomes = ['aceite', 'divulgacao_portfolio', 'declaracao', 'versao_clausulas', 'aceite_em'];
  SECOES.forEach(function (secao) { secao[1].forEach(function (c) { nomes.push(c[0]); }); });
  nomes.forEach(function (nome) {
    const valor = recebidos && recebidos[nome];
    campos[nome] = (Array.isArray(valor) ? valor : [valor])
      .filter(function (v) { return typeof v === 'string' && v.trim(); })
      .slice(0, 30)
      .map(function (v) { return v.trim().slice(0, 5000); });
  });
  return campos;
}

function validarCampos_(campos) {
  const faltando = [];
  SECOES.forEach(function (secao) {
    secao[1].forEach(function (c) { if (c[2] && !campos[c[0]].length) faltando.push(c[1]); });
  });
  if (faltando.length) return 'Falta preencher: ' + faltando.join(', ') + '.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(campos.rep_email[0])) return 'Confira o e-mail do representante.';
  const doc = campos.cnpj[0].toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (!cpfValido_(doc) && !cnpjValido_(doc)) return 'Confira o CPF ou CNPJ.';
  const semAceite = CLAUSULAS.filter(function (c) { return campos.aceite.indexOf(c) < 0; });
  if (semAceite.length) return 'Falta aceitar: ' + semAceite.join(', ') + '.';
  if (!campos.divulgacao_portfolio.length) return 'Escolha se autoriza ou não a divulgação no portfólio.';
  if (!campos.declaracao.length) return 'Falta marcar a declaração final.';
  return '';
}

function validarArquivos_(arquivos) {
  if (arquivos === undefined || arquivos === null) return '';
  if (!Array.isArray(arquivos)) return 'Arquivos inválidos.';
  if (arquivos.length > MAXIMO_DE_ARQUIVOS) return 'Envie no máximo ' + MAXIMO_DE_ARQUIVOS + ' arquivos.';
  let total = 0;
  for (let i = 0; i < arquivos.length; i++) {
    const a = arquivos[i];
    if (!a || typeof a.nome !== 'string' || typeof a.base64 !== 'string') return 'Arquivos inválidos.';
    const nome = limparNome_(a.nome);
    const tipo = descobrirTipo_(nome, a.base64);
    if (!tipo) return 'O arquivo "' + nome + '" não é aceito. Envie imagem (JPG, PNG, WebP, GIF, HEIC), PDF ou vídeo (MP4, MOV, WebM).';
    const tamanho = a.base64.length * 3 / 4;
    const limite = tipo.indexOf('video/') === 0 ? LIMITE_VIDEO : LIMITE_IMAGEM_PDF;
    if (tamanho > limite + 3) return 'O arquivo "' + nome + '" passa de ' + limite / MB + ' MB.';
    total += tamanho;
  }
  return total > LIMITE_TOTAL + 100 ? 'Os arquivos somam mais de ' + LIMITE_TOTAL / MB + ' MB.' : '';
}

// Confere a extensão E o conteúdo real do arquivo. Devolve o tipo, ou '' se não for aceito.
function descobrirTipo_(nome, base64) {
  const TIPOS = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf',
    mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm'
  };
  const extensao = (nome.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
  const tipo = Object.prototype.hasOwnProperty.call(TIPOS, extensao) ? TIPOS[extensao] : '';
  if (!tipo) return '';

  let inicio;
  try {
    inicio = Utilities.base64Decode(base64.slice(0, 32)).map(function (b) { return String.fromCharCode(b & 255); }).join('');
  } catch (erro) {
    return '';
  }
  const bloco = inicio.slice(4, 8);
  const marca = inicio.slice(8, 12);
  const marcaDeImagem = /^(hei|hev|mif|msf|avi)/.test(marca);
  let certo = false;
  if (tipo === 'image/jpeg') certo = inicio.indexOf('\xFF\xD8\xFF') === 0;
  else if (tipo === 'image/png') certo = inicio.indexOf('\x89PNG') === 0;
  else if (tipo === 'image/gif') certo = inicio.indexOf('GIF8') === 0;
  else if (tipo === 'image/webp') certo = inicio.indexOf('RIFF') === 0 && marca === 'WEBP';
  else if (tipo === 'application/pdf') certo = inicio.indexOf('%PDF') === 0;
  else if (tipo === 'video/webm') certo = inicio.indexOf('\x1A\x45\xDF\xA3') === 0;
  else if (tipo.indexOf('image/hei') === 0) certo = bloco === 'ftyp' && marcaDeImagem;
  else certo = (bloco === 'ftyp' && !marcaDeImagem) || /^(moov|mdat|wide|free)$/.test(bloco);
  return certo ? tipo : '';
}

function contarEnvioDoDia_() {
  const propriedades = PropertiesService.getScriptProperties();
  const hoje = Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd');
  const partes = String(propriedades.getProperty('envios') || '').split('|');
  const quantos = partes[0] === hoje ? Number(partes[1]) : 0;
  if (quantos >= ENVIOS_POR_DIA) return false;
  propriedades.setProperty('envios', hoje + '|' + (quantos + 1));
  return true;
}

// ================ SALVA NO DRIVE E AVISA ===================

function salvar_(campos, arquivos) {
  const agora = new Date();
  const empresa = semDocumento_(campos.razao_social[0]);
  const servico = semDocumento_(campos.servico[0]);
  const nomeDaPasta = Utilities.formatDate(agora, FUSO, "yyyy-MM-dd HH'h'mm") + ' - ' + limparNome_(empresa).slice(0, 100);
  const pasta = DriveApp.getFolderById(PASTA_PRINCIPAL_ID).createFolder(nomeDaPasta);

  try {
    pasta.createFile(montarPdf_(campos, arquivos, agora));
    arquivos.forEach(function (a) {
      const nome = limparNome_(a.nome);
      pasta.createFile(Utilities.newBlob(Utilities.base64Decode(a.base64), descobrirTipo_(nome, a.base64), nome));
    });
  } catch (erro) {
    pasta.setTrashed(true); // não deixa pasta pela metade
    throw erro;
  }

  // Daqui em diante as respostas já estão salvas: falha na planilha ou no e-mail
  // não pode virar erro para o cliente.
  const link = pasta.getUrl();
  let avisoPlanilha = '';
  try {
    abrirAba_().appendRow([
      Utilities.formatDate(agora, FUSO, 'dd/MM/yyyy HH:mm'), empresa, semDocumento_(campos.rep_nome[0]),
      campos.rep_tel[0], servico, link
    ].map(textoSeguro_));
  } catch (erro) {
    console.error('Planilha: ' + erro);
    avisoPlanilha = '\n\nAtenção: a linha na planilha de controle não foi gravada. Anote manualmente.';
  }
  try {
    MailApp.sendEmail({
      to: EMAIL_AVISO,
      subject: 'Novo formulário de contratação: ' + empresa.replace(/\s+/g, ' ').slice(0, 100),
      body: 'Chegou um formulário novo.\n\nEmpresa: ' + empresa + '\nServiço: ' + servico + '\nPasta: ' + link + avisoPlanilha
    });
  } catch (erro) {
    console.error('E-mail: ' + erro);
  }
}

function abrirAba_() {
  const planilha = abrirPlanilha_();
  const aba = planilha.getSheetByName(NOME_DA_ABA) || planilha.insertSheet(NOME_DA_ABA);
  if (aba.getLastRow() === 0) aba.appendRow(['Data', 'Empresa', 'Representante', 'WhatsApp', 'Serviço', 'Link da pasta']);
  return aba;
}

// Usa a planilha configurada, a que já foi criada antes ou, se não houver, cria uma.
function abrirPlanilha_() {
  if (PLANILHA_ID) return SpreadsheetApp.openById(PLANILHA_ID);
  const propriedades = PropertiesService.getScriptProperties();
  const trava = LockService.getScriptLock();
  trava.waitLock(20000); // dois envios ao mesmo tempo não criam duas planilhas
  try {
    const salvo = propriedades.getProperty('planilhaId');
    if (salvo) return SpreadsheetApp.openById(salvo);

    const pasta = DriveApp.getFolderById(PASTA_PRINCIPAL_ID);
    const existentes = pasta.getFilesByName(NOME_DA_PLANILHA);
    let planilha;
    if (existentes.hasNext()) {
      planilha = SpreadsheetApp.openById(existentes.next().getId());
    } else {
      planilha = SpreadsheetApp.create(NOME_DA_PLANILHA);
      planilha.getSheets()[0].setName(NOME_DA_ABA);
      DriveApp.getFileById(planilha.getId()).moveTo(pasta);
    }
    propriedades.setProperty('planilhaId', planilha.getId());
    return planilha;
  } finally {
    trava.releaseLock();
  }
}

function montarPdf_(campos, arquivos, agora) {
  const linha = function (titulo, valor) {
    return '<tr><td class="t">' + escapar_(titulo) + '</td><td>' + (escapar_(valor).replace(/\r?\n/g, '<br>') || '—') + '</td></tr>';
  };
  let html = '<html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:11pt;color:#101923}' +
    'h1{font-size:18pt}h2{font-size:13pt;color:#8f671c;margin:18pt 0 6pt}table{width:100%;border-collapse:collapse}' +
    'td{border-bottom:1px solid #ccc;padding:5pt;vertical-align:top}.t{width:36%;font-weight:bold}</style></head><body>' +
    '<h1>Fábrica de Donos — Formulário de contratação</h1><p>Recebido em ' +
    Utilities.formatDate(agora, FUSO, "dd/MM/yyyy 'às' HH:mm:ss") + ' (horário de Fortaleza)</p>';
  SECOES.forEach(function (secao) {
    html += '<h2>' + escapar_(secao[0]) + '</h2><table>' +
      secao[1].map(function (c) { return linha(c[1], campos[c[0]].join(', ')); }).join('') + '</table>';
  });
  html += '<h2>4. Cláusulas e acordo</h2><table>' +
    CLAUSULAS.map(function (c) { return linha(c, c === 'LGPD' ? 'Li e estou ciente' : 'Li e concordo'); }).join('') +
    linha('Versão das cláusulas', (campos.versao_clausulas[0] || 'Não informada').slice(0, 20)) +
    linha('Aceite no aparelho do cliente', dataDoAceite_(campos.aceite_em[0])) +
    linha('Recebido pelo servidor', Utilities.formatDate(agora, FUSO, "dd/MM/yyyy 'às' HH:mm:ss")) +
    linha('Divulgação no portfólio', campos.divulgacao_portfolio[0]) +
    linha('Declaração final', 'Declarou que as informações são verdadeiras, que tem autorização para usar os materiais enviados que concorda com as cláusulas comerciais e que está ciente do uso dos dados.') +
    '</table><h2>Arquivos recebidos</h2><table>' +
    (arquivos.length ? arquivos.map(function (a) { return linha(a.campo === 'logo' ? 'Logomarca' : 'Foto ou vídeo', limparNome_(a.nome)); }).join('') : linha('Arquivos', 'Nenhum')) +
    '</table></body></html>';
  return Utilities.newBlob(html, 'text/html', 'respostas.html').getAs('application/pdf').setName('Respostas e aceites.pdf');
}

// ======================= AUXILIARES ========================

function responder_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}

// Razão social de MEI costuma trazer o CPF do dono. Tira CPF e CNPJ do que vai
// para o nome da pasta, a planilha e o e-mail. No PDF o texto fica completo.
function semDocumento_(texto) {
  const limpo = String(texto)
    // CNPJ só com números ou com letras: tira quando os dígitos conferem
    .replace(/[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/?[0-9A-Z]{4}-?\d{2}/gi, function (achado) {
      return cnpjValido_(achado.toUpperCase().replace(/[^0-9A-Z]/g, '')) ? '' : achado;
    })
    .replace(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/g, '')
    .replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, '')
    .replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  return limpo || 'Empresa sem nome';
}

function cpfValido_(doc) {
  if (!/^\d{11}$/.test(doc) || /^(\d)\1+$/.test(doc)) return false;
  return [9, 10].every(function (n) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(doc[i]) * (n + 1 - i);
    return (soma * 10 % 11) % 10 === Number(doc[n]);
  });
}

function cnpjValido_(doc) {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(doc) || /^(\d)\1+$/.test(doc)) return false;
  return [12, 13].every(function (n) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += (doc.charCodeAt(i) - 48) * ((n - 1 - i) % 8 + 2);
    const resto = soma % 11;
    return (resto < 2 ? 0 : 11 - resto) === Number(doc[n]);
  });
}

function dataDoAceite_(texto) {
  const data = new Date(texto || '');
  return isNaN(data) ? 'Não informada' : Utilities.formatDate(data, FUSO, "dd/MM/yyyy 'às' HH:mm:ss");
}

function limparNome_(nome) {
  return String(nome).replace(/[\u0000-\u001f\\\/]/g, '_').trim().slice(-150) || 'arquivo';
}

// Impede que um texto digitado vire fórmula na planilha.
function textoSeguro_(valor) {
  return /^[=+\-@\t]/.test(valor) ? "'" + valor : valor;
}

function escapar_(texto) {
  return String(texto || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Rode esta função uma vez, antes de publicar. Ela pede as permissões, confere a
// pasta, cria a planilha de controle e manda um e-mail de teste.
function testarConfiguracao() {
  const pasta = DriveApp.getFolderById(PASTA_PRINCIPAL_ID);
  const aba = abrirAba_();
  MailApp.sendEmail(EMAIL_AVISO, 'Teste do formulário de contratação', 'A configuração do formulário está funcionando.');
  console.log('Tudo certo. Pasta: ' + pasta.getName() + ' | Planilha: ' + aba.getParent().getUrl() + ' | Avisos para: ' + EMAIL_AVISO);
}

/* ================ PASSO A PASSO PARA PUBLICAR ================

 Faça tudo logada na conta Google da empresa, que é editora da pasta.
 Se o navegador tiver outras contas abertas, use uma janela anônima.

 1. No Drive, abra a pasta principal > Compartilhar e confira que o acesso
    geral está como "Restrito": ela vai guardar CPF e CNPJ.
 2. Entre em script.google.com, clique em "Novo projeto", apague o que
    aparecer, cole este código inteiro e salve.
 3. No menu de funções, escolha "testarConfiguracao" e clique em "Executar".
    Autorize o acesso ao Drive, às planilhas e ao envio de e-mail.
    Se aparecer "O Google não verificou este app", clique em "Avançado" e
    continue: o app é este código, na sua própria conta.
 4. Confira o resultado: a planilha "Controle de formulários — Fábrica de Donos"
    aparece dentro da pasta e chega um e-mail de teste na caixa da empresa.
 5. Clique em "Implantar" > "Nova implantação" > engrenagem > "App da Web".
      Executar como: Eu
      Quem pode acessar: Qualquer pessoa
    Clique em "Implantar".
 6. Copie a "URL do app da Web", que termina em /exec. Abra-a no navegador:
    deve aparecer "Recebimento de formulários ativo."
 7. No VS Code, abra outputs/fabrica-de-donos/formulario.html, procure
    URL_APPS_SCRIPT e cole a URL entre as aspas.

 Se mudar o código depois: "Implantar" > "Gerenciar implantações" > lápis >
 Versão "Nova versão" > "Implantar". Assim a URL continua a mesma.
============================================================== */
