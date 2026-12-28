# PRD — Gestão de Impressão 3D

Versão 1 · 27 de dezembro de 2026

## 1. Visão e objetivo

Aplicativo web próprio para administrar uma empresa de impressão 3D (MEI) que está começando: do primeiro contato com o cliente até o dinheiro no caixa. Hoje há uma impressora Creality SPARKX i7 com CFS Lite (4 cores), e o sistema já nasce preparado para várias.

**Metas principais:** aumentar o fechamento de orçamentos e o lucro.

**Princípios**

- Registrar qualquer coisa em poucos toques, pelo celular ou pelo Telegram.
- Não pedir dado que ninguém consegue medir. O estoque é controlado por rolo, sem pesagem diária.
- Números vêm do banco. A IA interpreta e sugere, mas não calcula dinheiro.
- Cada preço enviado fica congelado, mesmo que os custos mudem depois.

## 2. Usuários e canais

Dois usuários (o casal), cada um com seu login e as mesmas permissões. Toda alteração registra quem fez.

Canais de origem: WhatsApp, Instagram, Shopee, Mercado Livre, presencial, indicação e outros (lista editável). Cada canal tem taxa percentual e taxa fixa configuráveis.

## 3. Escopo

**Entra na versão 1:** funil de prospecção, clientes, orçamentos, pedidos, fila de produção, rolos e insumos, catálogo, financeiro, metas, painel e assistente no Telegram.

**Fica para depois:** histórico de conversas do WhatsApp, integração automática com Shopee e Mercado Livre, leitura automática da impressora (viabilidade a confirmar), loja online e emissão fiscal.

## 4. Identidade visual

São duas marcas na frente e uma única operação por trás.

| Marca | Foco | Identidade |
| --- | --- | --- |
| Creajoy Lab | Loja do filho, com o mascote Noah | Manual de marca pronto |
| Pi Lab (3D Maker Studio) | Nicho empresarial | Logo pronta, manual a criar |

- **Compartilhado:** usuários, impressoras, fila, rolos, insumos, cadastro de clientes e caixa (mesmo MEI).
- **Por marca:** logo, cores, contatos, redes, catálogo, orçamento em PDF e link.
- **Registro:** toda oportunidade, orçamento, pedido e receita tem uma marca. Despesa comum pode ficar sem marca.
- **Análises:** metas, fechamento e lucro por marca e no consolidado. O limite do MEI soma as duas.

O aplicativo usa por enquanto a identidade Creajoy. O tema escuro é o padrão.

| Elemento | Tema escuro (padrão) | Tema claro |
| --- | --- | --- |
| Fundo | #0B111E | #F6F7F9 |
| Superfície | #141C2E | #FFFFFF |
| Texto | #ECEEF2 | #0B111E |
| Cor principal | #00AEEF | #4859AB |
| Destaque | #FFE600 | #FFE600, só como preenchimento com texto escuro |
| Sucesso | #80C342 | #3F7A1C |
| Alerta | #FFE600 | #8A5A00 |
| Erro | #FF7B72 | #C42B2B |

- **Fonte:** Satoshi, hospedada no próprio aplicativo (conferir a licença), com algarismos alinhados nos valores. A logo entra como imagem.
- **Mascote Noah:** telas vazias, confirmações de sucesso e materiais da Creajoy.
- **Pi Lab (provisório, tirado da logo):** grafite #2B2F36, ciano #22BDEB, azul #4A6CD8 e laranja #F07A2A.
- **Layout:** menu lateral no computador e barra inferior no celular (Início, Orçamentos, Pedidos, Produção, Mais). Seletor de marca no topo: Todas, Creajoy ou Pi Lab.
- **Componentes:** cartões com cantos de 8 px, tabelas que viram lista no celular, botão flutuante de registro rápido.
- **Estados:** toda tela tem carregando, vazio (com ação sugerida) e erro.
- **Acesso:** instalável no celular como PWA, contraste AA e alvos de toque de 44 px.

## 5. Telas

| Tela | O que mostra | Ações principais |
| --- | --- | --- |
| Início | Lucro do mês, meta, orçamentos em aberto, fila, alertas | Novo orçamento, registrar venda ou despesa |
| Funil | Colunas: novo, em conversa, orçado, ganho, perdido | Mover, agendar retorno, motivo da perda |
| Clientes | Contatos, canal, histórico, total comprado | Cadastrar, abrir conversa no WhatsApp |
| Orçamentos | Lista por situação e validade | Calcular, gerar PDF e link, duplicar, converter em pedido |
| Pedidos | Prazo, sinal, saldo, situação | Avançar etapa, registrar pagamento |
| Produção | Fila por impressora e slots do CFS | Iniciar, concluir, marcar falha |
| Estoque | Rolos por cor e situação, insumos | Cadastrar rolo, acabou e trocar |
| Catálogo | Produtos com fotos, peso, tempo e preço | Orçar a partir do produto |
| Financeiro | Caixa, a pagar, a receber, resultado, MEI | Lançar, baixar, exportar CSV |
| Metas e análises | Fechamento, lucro, canais, perdas, gargalos | Definir meta, ver detalhe |
| Assistente | Histórico de ações da IA e consumo de tokens | Revisar e desfazer |
| Configurações | Custos, canais, impressoras, usuários, chave de IA, Telegram | Editar e testar conexão |

## 6. Fluxos e situações

**Fluxo principal:** contato → orçamento → aprovação → sinal → produção → acabamento → entrega → saldo recebido.

- **Orçamento:** rascunho, enviado, aprovado, recusado, vencido. Recusa pede motivo (preço, prazo, sumiu, outro).
- **Pedido:** aguardando sinal, na fila, imprimindo, acabamento, pronto, entregue, cancelado.
- **Impressão:** planejada, imprimindo, concluída, falhou.
- **Link do orçamento:** endereço aleatório, com validade, sem custos nem margem à mostra, com botão de aprovar.
- **Retorno:** orçamento enviado e sem resposta em 2 dias gera lembrete.

## 7. Cálculo de custo e preço

### 7.1 Entrada vinda do fatiador

Cada mesa registra o tempo, o peso **total** por cor e o número de trocas. O total já inclui o modelo, a purga (“Limpo”) e a torre.

Exemplo da Poké Ball (11h59, 156 trocas):

| Cor | Modelo | Purga | Torre | Total |
| --- | --- | --- | --- | --- |
| Branco | 42,00 g | 30,12 g | 7,71 g | 79,83 g |
| Preto | 4,77 g | 20,21 g | 4,85 g | 29,83 g |
| Vermelho | 45,24 g | 12,15 g | 1,91 g | 59,30 g |
| Total | 92,00 g | 62,48 g | 14,47 g | 168,96 g |

Aqui, 76,95 g (cerca de 46%) são purga e torre, e entram no preço. O custo de 5,07 mostrado pelo fatiador não é usado: o sistema calcula com o preço real de cada rolo.

### 7.2 Fórmulas

- Material = soma, por cor, de gramas × preço do rolo ÷ peso do rolo.
- Energia = potência média (kW) × horas × tarifa.
- Máquina = horas × valor hora (depreciação e manutenção).
- Risco de falha = percentual × (material + energia + máquina).
- Custo = material + energia + máquina + risco + mão de obra + insumos e embalagem.
- Preço = (custo + taxa fixa) ÷ (1 − taxa do canal − imposto − margem).

A margem é sobre o preço de venda. A tela mostra também o markup equivalente. O sistema bloqueia combinações em que taxas e margem somem 100% ou mais.

### 7.3 Exemplo com parâmetros ilustrativos

Filamento a R$ 110/kg, 150 W, R$ 0,85/kWh, máquina a R$ 1,00/h, risco de 10%, 20 minutos de trabalho a R$ 20/h e embalagem de R$ 3,00.

| Item | Valor |
| --- | --- |
| Material | R$ 18,59 |
| Energia | R$ 1,53 |
| Máquina | R$ 11,98 |
| Risco | R$ 3,21 |
| Mão de obra | R$ 6,67 |
| Embalagem | R$ 3,00 |
| **Custo** | **R$ 44,98** |
| Preço direto, margem 50% | R$ 89,96 |
| Preço em canal com taxa de 20% | R$ 149,93 |

As taxas reais de cada marketplace devem ser cadastradas antes de vender. Potência e valor hora devem ser trocados por valores medidos. Orçamentos com várias mesas somam os custos antes de aplicar a margem. Também há preço mínimo por pedido e arredondamento configurável.

## 8. Estoque por rolo

1. Cadastrar o rolo: material, cor, marca, peso nominal, preço pago e data.
2. Colocar em um slot do CFS (1 a 4).
3. Quando acabar, tocar em **Acabou** e escolher o rolo novo.

Situações: fechado, em uso, acabado.

Sem trabalho extra, o sistema desconta as gramas de cada impressão registrada para **estimar** o saldo. Quando o rolo acaba, a diferença entre o peso nominal e o registrado aparece como “perda não identificada” (purga inicial, testes, falhas esquecidas). Com alguns rolos encerrados, isso indica quanto acrescentar ao risco.

Na falha de impressão, basta informar o quanto avançou (25, 50, 75% ou outro). O sistema lança a fração como desperdício.

Alerta de reposição: nenhuma reserva fechada da mesma cor e saldo estimado abaixo do limite. Insumos (argolas, ímãs, caixas) têm quantidade e mínimo.

## 9. Importação do fatiador

- **Manual:** digitar tempo e total por cor.
- **Print no Telegram ou no app:** a IA lê a tabela, o sistema confere se a soma das cores bate com o total e pede confirmação.
- **Arquivo fatiado (G-code ou 3MF):** leitura direta, sem IA. Testar com arquivos reais do Creality Print antes de prometer o recurso.

## 10. Financeiro

- Lançamentos de receita e despesa com categoria, forma de pagamento, competência, vencimento e data de pagamento.
- Sinal e saldo ligados ao pedido.
- Categorias iniciais: vendas, filamento, insumos, energia, taxas de canal, frete, manutenção, equipamentos, DAS, marketing, outros.
- Resultado mensal: receita − custos diretos − taxas − despesas fixas.
- Comparação entre custo orçado e custo real do pedido.
- Painel MEI: faturamento acumulado no ano contra o limite (campo configurável, conferir com o contador) e lembrete do DAS.
- Energia e depreciação entram no custo gerencial, sem duplicar a conta de luz no caixa.
- Exportação CSV.

## 11. Metas e inteligência

**Indicadores:** taxa de fechamento (aprovados ÷ orçamentos já decididos, incluindo vencidos), lucro líquido, ticket médio, lucro por hora de máquina, ocupação da impressora, desperdício e prazo cumprido.

Como o negócio está começando, os primeiros 60 dias formam a linha de base. As metas são definidas depois, sem comparar com números inventados.

| Alerta (limites editáveis) | Sugestão |
| --- | --- |
| Orçamento sem retorno há 2 dias | Mensagem de acompanhamento |
| Fechamento abaixo da meta | Ver motivos de recusa por canal |
| Margem real abaixo da orçada | Rever parâmetro que mais divergiu |
| Falhas acima de 10% | Agrupar por material, cor e impressora |
| Fila maior que o prazo prometido | Ajustar prazos ou avaliar outra máquina |
| Canal com margem baixa | Rever preço ou priorizar outro canal |

Os alertas são regras em SQL, sem custo de IA.

## 12. Assistente no Telegram

### 12.1 Funcionamento

O bot atua no grupo do casal. Responde a menções, comandos e respostas a ele, o que economiza tokens. Comandos fixos (/hoje, /fila, /caixa, /atrasados) respondem sem IA.

### 12.2 Ferramentas

A IA só usa funções definidas, as mesmas regras de negócio da tela:

| Grupo | Funções | Confirmação |
| --- | --- | --- |
| Consultas | buscar cliente, pedido, orçamento, estoque, caixa, indicadores | Não |
| Registros simples | criar contato, anotação, tarefa, lembrete | Não, com desfazer |
| Operação | criar orçamento, mudar situação, trocar rolo, registrar falha | Botão |
| Dinheiro e exclusão | lançar, baixar, cancelar, arquivar | Botão, com resumo do que muda |

Não há SQL livre, acesso a arquivos do servidor nem leitura de chaves. Exclusão é sempre arquivamento.

### 12.3 Economia de tokens

- Modelo barato para entender pedidos; modelo forte só para análises.
- Histórico curto (últimas mensagens e um resumo).
- Ferramentas carregadas por assunto e respostas enxutas do banco.
- Teto mensal em reais, com aviso em 80% e corte em 100%. Os comandos fixos continuam.
- Resumo diário montado por SQL; uma análise semanal com IA.

### 12.4 Conhecimento (RAG)

RAG só para textos: anotações, procedimentos, perfis de material, políticas de preço e respostas prontas. Trechos por título, busca combinada (texto e vetor no pgvector), no máximo 5 trechos, com fonte. Saldos, preços e datas sempre vêm das funções.

### 12.5 Provedores

Camada única para OpenAI, Google e Anthropic, com modelo escolhido nas configurações. Os vetores (embeddings) têm configuração própria, pois nem todo provedor de texto oferece esse serviço.

## 13. Banco de dados

PostgreSQL com pgvector. Todas as tabelas têm id (UUID), criado\_em, atualizado\_em, criado\_por e arquivado\_em. Dinheiro em centavos (inteiro), peso em miligramas, tempo em segundos.

| Tabela | Campos principais |
| --- | --- |
| usuarios | nome, email, senha\_hash, telegram\_id |
| canais | nome, taxa\_bps, taxa\_fixa |
| contatos | nome, telefone, instagram, canal\_id, tipo (prospecto ou cliente), consentimento |
| oportunidades | contato\_id, etapa, valor\_estimado, proximo\_retorno, motivo\_perda |
| interacoes | contato\_id, tipo, texto, data |
| produtos | nome, descricao, preco\_sugerido, ativo |
| produto\_mesas | produto\_id, tempo\_s, trocas, unidades |
| mesa\_filamentos | mesa\_id, material, cor, modelo\_mg, purga\_mg, torre\_mg, total\_mg |
| orcamentos | numero, contato\_id, canal\_id, situacao, validade, total, token\_hash |
| orcamento\_itens | orcamento\_id, produto\_id, descricao, quantidade, parametros\_json, custo, preco |
| pedidos | numero, orcamento\_id, contato\_id, situacao, prazo, total |
| impressoras | nome, modelo, potencia\_media\_w, valor\_hora, ativa |
| impressoes | pedido\_id, impressora\_id, mesa\_id, situacao, inicio, fim, progresso\_falha |
| impressao\_consumos | impressao\_id, rolo\_id, mg |
| rolos | material, cor, marca, peso\_nominal\_mg, preco, situacao, impressora\_id, slot |
| insumos | nome, unidade, quantidade, minimo, custo |
| insumo\_movimentos | insumo\_id, quantidade, motivo, pedido\_id |
| manutencoes | impressora\_id, tipo, data, custo, nota |
| lancamentos | tipo, categoria\_id, valor, competencia, vencimento, pago\_em, pedido\_id, forma |
| categorias | nome, tipo |
| metas | indicador, periodo, valor\_alvo |
| alertas | regra, entidade, situacao |
| tarefas | titulo, responsavel\_id, prazo, concluida\_em |
| anexos | entidade, entidade\_id, caminho, tipo, tamanho |
| documentos e trechos | titulo, texto, hash, embedding |
| configuracoes | chave, valor\_json |
| segredos | provedor, valor\_cifrado |
| ia\_mensagens e ia\_uso | chat\_id, resumo, modelo, tokens, custo |
| acoes\_pendentes | funcao, argumentos, solicitante\_id, expira\_em |
| auditoria | usuario\_id, origem, acao, antes, depois |

Saldo de rolo e totais do financeiro são calculados por consultas (views), evitando valores duplicados. Numeração de pedidos e orçamentos usa sequência do banco.

**Marcas:** a tabela `marcas` guarda nome, logo, cores, contatos e rodapé do orçamento. Os campos `marca_id` entram em oportunidades, produtos, orcamentos, pedidos, lancamentos (opcional) e metas (opcional). O assistente pergunta a marca quando não for óbvia.

## 14. Arquitetura e publicação

A VPS mostra 2 núcleos, 7,8 GB de RAM (2,4 GB em uso) e 94 GB de disco (11,6 GB em uso). Há folga para este aplicativo.

**Projeto novo no EasyPanel, separado do n8n:**

| Serviço | Função |
| --- | --- |
| app | Next.js com TypeScript: telas e API |
| worker | Bot do Telegram, lembretes, alertas, resumos e indexação |
| banco | PostgreSQL com pgvector, sem porta pública |

- **Banco:** PostgreSQL dedicado, mais leve que manter um Supabase completo só para isto. Acesso com Drizzle e migrações versionadas. Fila de tarefas no próprio Postgres, sem usar o Redis do n8n.
- **Login:** biblioteca de autenticação consolidada (Better Auth), sem cadastro público.
- **Arquivos:** volume persistente, com acesso só autenticado.
- **Repositório:** pastas apps/web, apps/worker, packages/core (regras e cálculo), packages/db e docs.
- **Fluxo:** desenvolvimento no PC → branch → testes no GitHub Actions → merge na main → publicação no EasyPanel. Migrações rodam antes da nova versão.

## 15. Segurança e LGPD

- Repositório privado; segredos só em variáveis do EasyPanel, nunca no GitHub.
- HTTPS, cookies seguros, limite de tentativas e segundo fator no login.
- Autorização conferida no servidor em toda rota.
- Webhook do Telegram com token secreto; aceita somente o ID do grupo **e** os dois IDs de usuário.
- Chave de IA cifrada no banco, com chave mestra em variável de ambiente.
- Texto de cliente e de anexos é tratado como dado, nunca como instrução para a IA.
- Confirmações expiram e só valem para os dois usuários.
- Backup diário cifrado fora da VPS, retenção de 30 dias e teste de restauração mensal.
- Coletar apenas o necessário do cliente, permitir exportar e anonimizar, e não enviar telefone ou endereço à IA sem necessidade.

## 16. Fases de construção

| Fase | Entrega | Pronta quando |
| --- | --- | --- |
| 1. Base | Repositório, publicação, login, banco, backup | Publica pelo GitHub e um backup é restaurado |
| 2. Orçar | Clientes, cálculo, rolos, orçamento, PDF e link | O exemplo da seção 7.3 dá os mesmos valores |
| 3. Vender e produzir | Funil, pedidos, fila, falhas, catálogo | Um pedido vai do contato à entrega |
| 4. Financeiro | Caixa, contas, resultado, MEI | O mês fecha e bate com os lançamentos |
| 5. Assistente | Telegram, ferramentas, confirmações, teto de gasto | Estranho é ignorado e nada muda em dinheiro sem botão |
| 6. Inteligência | Metas, alertas, resumo semanal, RAG | Alertas apontam registros reais |

A fase 2 já permite vender, então deve entrar em uso assim que ficar pronta.

## 17. Pendências

- Arquivos das logos em SVG ou PNG sem fundo, poses do Noah e manual da Pi Lab.
- Domínio ou subdomínio do aplicativo.
- Preço pago na impressora e nos filamentos, tarifa de energia e valor da hora de trabalho.
- Provedor de IA inicial e teto mensal.
- Taxas atuais da Shopee e do Mercado Livre.
- Direitos de marca: peças de personagens licenciados, como a Poké Ball, podem ter anúncio removido ou gerar reclamação, sobretudo em marketplaces. Priorizar modelos próprios ou com licença comercial.
