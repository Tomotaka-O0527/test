// SAP用語集。1行1語：英語（別名は , 区切り。大文字の略語は大文字の時だけ一致）| 日本語 | 説明 | T-code・テーブルなど
// 自由に書き足せます。変更したら sw.js の番号を上げてください。
const SAP_TERMS = String.raw`
client|クライアント|the highest organizational level in an SAP system; a self-contained unit with its own master data and tables|MANDT / T000
company code|会社コード|the smallest unit for which a complete, independent set of accounts can be drawn up for external reporting|BUKRS / T001
company|会社|an organizational unit used for consolidated reporting; it can group one or more company codes|RCOMP / T880
plant|プラント|an organizational unit where materials are produced or kept, or services are provided; most logistics data is maintained at this level|WERKS / T001W
storage location|保管場所|a subdivision of a plant where stock is physically kept and managed by quantity|LGORT / T001L
warehouse number|倉庫番号|a unit that represents a warehouse complex in warehouse management|LGNUM
storage bin|棚番|the smallest addressable space in a warehouse|LGPLA
purchasing organization,purchase organization|購買組織|the unit that negotiates conditions with suppliers and is responsible for procurement|EKORG / T024E
reference purchasing organization|参照購買組織|a purchasing organization whose contracts and conditions other purchasing organizations can use|
purchasing group|購買グループ|a buyer or group of buyers responsible for certain purchasing activities; not part of the enterprise structure|EKGRP / T024
controlling area|管理領域|the unit in which cost accounting is carried out; one or more company codes can be assigned to it|KOKRS / TKA01
chart of accounts|勘定コード表|a list of all G/L accounts used by one or more company codes|KTOPL
enterprise structure|企業構造|the way a company is represented in the system through organizational units and their assignments|SPRO
organizational unit|組織単位|an element of the enterprise structure, such as a company code, plant or purchasing organization|
sales organization|販売組織|the unit responsible for selling products and services|VKORG / TVKO
valuation area|評価エリア|the level at which materials are valuated: plant or company code (in S/4HANA, normally plant)|BWKEY / T001K
valuation class|評価クラス|a key in the material master that helps determine which G/L accounts are posted to for a material|BKLAS / T025
valuation category|評価カテゴリ|the criterion by which stock of a material is split for separate valuation|BWTTY
valuation type|評価タイプ|a characteristic of a partial stock in split valuation, e.g. in-house or external|BWTAR
split valuation|分割評価|valuating different partial stocks of the same material separately|
valuation|評価|determining the monetary value of materials or stock|
valuation grouping code|評価グループコード|a key that groups valuation areas for automatic account determination|BWMOD / T001K
account determination,automatic account determination|勘定設定（自動勘定設定）|the function that finds the G/L accounts for a transaction automatically from configuration|OBYC / T030
account modifier,account grouping code|勘定修正|a key used to differentiate account determination further within a transaction key|KTOMO
transaction key,transaction event key|取引キー（処理キー）|a key such as BSX or WRX that identifies a type of posting line in account determination|KTOSL
value string|値文字列|a group of transaction keys assigned to a movement type, defining the postings it can create|T156W
material|品目|any good or service object managed with a material master record|MATNR
material master,material master record|品目マスタ|the central record of all data on a material, organised into views by department|MM01 / MM02 / MM03、MARA・MARC・MARD・MBEW
material type|品目タイプ|a grouping of materials with the same basic attributes, controlling number assignment, views and stock updating|MTART / T134
material group|品目グループ|a key used to group materials or services with similar characteristics|MATKL / T023
base unit of measure|基本数量単位|the unit in which stock of a material is managed; all other units are converted to it|MEINS
order unit|発注単位|the unit in which a material is ordered|BSTME
raw material|原材料|a material procured externally for further processing|ROH
semifinished product,semi-finished product|半製品|a material that has been partly processed and needs further work|HALB
finished product|製品|a material produced in-house and ready for sale|FERT
trading good|商品|a material bought and resold without processing|HAWA
nonstock material|非在庫品目|a material that is not kept in stock because it is consumed immediately|NLAG
nonvaluated material|非評価品目|a material managed by quantity but not by value|UNBW
batch|ロット|a quantity of a material with the same characteristics, managed separately from other quantities|CHARG / MCH1・MCHA
batch management|ロット管理|identifying and tracking partial quantities of a material by batch|
serial number|シリアル番号|a number given to a single item of a material to distinguish it from all others|SERNR
vendor,supplier|仕入先|a business partner from whom goods or services are procured; "vendor" in ECC is mostly "supplier" in S/4HANA|LIFNR / LFA1・LFB1・LFM1
business partner|ビジネスパートナ|a person or organization a company deals with; in S/4HANA suppliers and customers are maintained as business partners|BP / BUT000
customer vendor integration,CVI|得意先/仕入先統合|the function that synchronises business partners with customer and vendor master data|
partner function,partner role|取引先機能|the role a partner plays in a transaction, e.g. ordering address or invoicing party|PARVW
account group|勘定グループ|a key that controls number assignment and field status when a master record is created|KTOKK
purchasing info record,info record,purchase info record,PIR|購買情報|a record of the relationship between a material and a supplier, including price and conditions|ME11 / ME12 / ME13、EINA・EINE
source list|供給元一覧|a list of allowed, preferred and blocked sources of supply for a material in a plant over time|ME01 / EORD
source of supply|供給元|a supplier, plant or contract from which a material can be procured|
source determination|供給元決定|the process of finding possible sources of supply for a requirement|
quota arrangement|供給量割当|a rule that divides the total requirement for a material among several sources|MEQ1 / EQUK・EQUP
procurement|購買管理（調達）|the process of obtaining materials and services from outside or from another plant|
procurement type|調達タイプ|an indicator showing whether a material is produced in-house, bought externally or both|BESKZ
special procurement type,special procurement key|特殊調達タイプ|a key that specifies procurement more exactly, e.g. subcontracting or stock transfer|SOBSL
procure to pay,procure-to-pay,P2P|調達から支払まで（P2P）|the whole process from requirement and purchase order to goods receipt, invoice and payment|
purchase requisition,PR|購買依頼|an internal request to purchasing to procure a material or service|ME51N / ME52N / ME53N、BANFN / EBAN
purchase order,PO|購買発注|a formal request to a supplier to deliver materials or services on stated terms|ME21N / ME22N / ME23N、EBELN / EKKO・EKPO
purchasing document|購買伝票|a document used in purchasing: RFQ, purchase order, contract or scheduling agreement|EKKO・EKPO
purchase order history,PO history|購買発注履歴|the list of goods receipts and invoices posted against a purchase order item|EKBE
request for quotation,RFQ|見積依頼|an invitation to a supplier to submit a quotation|ME41（ECC）
quotation|見積|a supplier's offer stating prices and conditions|ME47（ECC）
outline agreement|包括契約|a longer-term agreement with a supplier; either a contract or a scheduling agreement|
contract|契約|an outline agreement without fixed delivery dates; items are called off by release orders|ME31K
quantity contract|数量契約|a contract in which an agreed total quantity is to be purchased|MK
value contract|金額契約|a contract in which an agreed total value is to be purchased|WK
scheduling agreement|分納契約|an outline agreement in which delivery dates and quantities are given in a delivery schedule|ME31L
schedule line|納入日程行|a line giving a quantity and delivery date for a document item|EKET
release order,contract release order|リリース発注（契約に基づく発注）|a purchase order that calls off materials or services from a contract|
release strategy|リリース方針|the set of rules defining who must approve a purchasing document and in what order|FRGSX / T16FS
release procedure|リリース手続|the approval process for purchasing documents|
release code|リリースコード|a key representing a person or position that gives approval|FRGCO
release|リリース（承認・解放）|to approve a document or free it for further processing; also a version of the software|
flexible workflow|柔軟なワークフロー|an S/4HANA approval workflow configured in an app instead of by a classic release strategy|
item category|明細カテゴリ|a key that controls how a purchasing item is processed: standard, consignment, subcontracting, stock transfer, service and so on|PSTYP
account assignment|勘定設定|specifying which cost object, such as a cost center or order, is charged|
account assignment category|勘定設定カテゴリ|a key that shows what type of object is charged and which details are needed|KNTTP / T163K
document type|伝票タイプ|a key that distinguishes kinds of documents and controls number ranges and screens|BSART / BLART
number range|番号範囲|an interval of numbers that can be assigned to documents or master records|SNRO
field selection|項目選択|configuration that decides whether a field is required, optional, display-only or hidden|
condition|条件|an agreed price, discount, surcharge, tax or freight charge|
condition type|条件タイプ|a key that identifies a kind of condition, such as gross price or discount|KSCHL / T685
condition record|条件レコード|a record storing the value of a condition for a given combination of keys|KONH・KONP
condition table|条件テーブル|a table that defines the key combination for condition records|
access sequence|アクセス順序|the order in which the system searches condition tables for a valid record|KOZGF
pricing procedure,calculation schema|価格設定表|the ordered list of condition types used to calculate a price|KALSM / T683
determination|決定|the process by which the system finds a value automatically from configuration|
delivery cost,delivery costs|諸掛費用|planned or unplanned costs such as freight and customs that arise with a delivery|
goods movement|在庫移動|any event that changes stock, such as a goods receipt, goods issue or transfer|MIGO / MATDOC
goods receipt,GR|入庫|the posting of goods received into stock or for consumption|MIGO / 移動タイプ101
goods issue,GI|出庫|a posting that reduces stock because material is withdrawn, consumed or shipped|MIGO / 移動タイプ201・261など
movement type|移動タイプ|a three-digit key that classifies a goods movement and controls its updates and postings|BWART / T156
transfer posting|振替転記|a posting that changes the stock type, material number or other attribute, with or without physical movement|移動タイプ309・321など
stock transfer|在庫転送|the removal of material from one location and its placement in another|移動タイプ301・311など
stock transport order,STO|在庫転送オーダー|a purchase order used to move stock between plants|伝票タイプUB
stock in transit|積送中在庫|stock that has left the issuing location but has not yet arrived at the receiving one|
return delivery|仕入先返品|sending goods back to the supplier after goods receipt|移動タイプ122
reversal|取消|a posting that cancels an earlier one|
material document|入出庫伝票|the document that records a goods movement; in S/4HANA it is stored in one table|MATDOC（ECCはMKPF・MSEG）
accounting document|会計伝票|the document that records the financial side of a business transaction|BKPF・BSEG
posting|転記|entering a transaction so that quantities, values or accounts are updated|
post|転記する|to enter a transaction so that quantities, values or accounts are updated|
posting date|転記日付|the date on which a document affects the accounts and which determines the period|BUDAT
document date|伝票日付|the date on which the original document was issued|BLDAT
posting period|会計期間|a period within the fiscal year to which postings are assigned|MONAT
fiscal year|会計年度|a twelve-month period for which a company draws up its accounts|GJAHR
unrestricted use stock,unrestricted-use stock,unrestricted stock,unrestricted use|利用可能在庫|valuated stock that can be used without any restriction|LABST
quality inspection stock,stock in quality inspection|品質検査中在庫|stock being checked and not yet available for use|INSME
blocked stock|保留在庫|stock that is not to be used, for example because it is damaged|SPEME
GR blocked stock|入庫保留在庫|goods accepted only conditionally; not yet valuated stock|移動タイプ103
stock type|在庫タイプ|the category showing whether stock is unrestricted, in inspection or blocked|
special stock|特殊在庫|stock managed separately because of its ownership or location, e.g. consignment stock|SOBKZ
consignment|委託（仕入先預託）|a process in which the supplier's goods are kept at your site but stay the supplier's property until withdrawn|明細カテゴリK
subcontracting|外注|having a supplier make a product from components that you provide|明細カテゴリL
pipeline material|パイプライン品目|a material such as water or electricity that flows directly into production without being stored|
reservation|入出庫予約|a request to keep material ready for later withdrawal|MB21 / RESB
physical inventory|実地棚卸|counting the actual stock and correcting book stock to match|MI01 / MI04 / MI07
cycle counting|循環棚卸|counting materials at regular intervals during the year, important ones more often|
inventory management,IM|在庫管理|the component that manages stock by quantity and value and records goods movements|MM-IM
inventory|在庫|the materials a company holds, or their value|
moving average price|移動平均価格|a price recalculated after each goods movement by dividing total value by total stock|VERPR
standard price|標準価格|a fixed price at which all goods movements are valuated; differences go to a price difference account|STPRS
price control|価格管理|the indicator showing whether a material is valuated at standard price (S) or moving average price (V)|VPRSV
price difference|価格差異|the amount by which a purchase or invoice price differs from the valuation price|PRD
material ledger|品目元帳|the function that keeps material values in several currencies and valuations; mandatory in S/4HANA|ACDOCA・CKMLHD
actual costing|実際原価計算|calculating the real cost of materials by assigning price differences at period end|
invoice verification,logistics invoice verification,LIV|請求書照合|checking a supplier's invoice against the purchase order and goods receipt, then posting it|MIRO / RBKP・RSEG
invoice|請求書|a supplier's request for payment for goods or services delivered|
three way match,three-way match|三点照合|comparing purchase order, goods receipt and invoice before payment|
GR/IR clearing account,GR/IR account,GR/IR|入庫/請求仮勘定|an account posted at goods receipt and cleared at invoice receipt|WRX / MR11
GR-based invoice verification,goods receipt based invoice verification|入庫基準請求書照合|matching an invoice to individual goods receipts rather than to the order as a whole|WEBRE
evaluated receipt settlement,ERS|入庫基準自動請求（ERS）|settling goods receipts automatically without waiting for an invoice|MRRL
credit memo|クレジットメモ|a document that reduces the amount owed to a supplier|
subsequent debit|後続借方|a charge added to an item already invoiced, changing its value but not its quantity|
invoice block,payment block|支払保留|an indicator that stops an invoice from being paid until it is released|MRBR
tolerance limit,tolerance|許容範囲|the amount by which a value may differ before the system warns or blocks|
overdelivery|過剰納入|delivery of more than the quantity ordered|
underdelivery|過少納入|delivery of less than the quantity ordered|
delivery completed indicator|納入完了フラグ|an indicator showing that no more goods receipts are expected for an item|ELIKZ
service entry sheet|サービス入力シート|a document recording services actually performed by a supplier|ML81N / ESSR
service master|サービスマスタ|a record describing an external service that can be procured|AC03
external services management|外部サービス管理|the component for procuring services from outside|MM-SRV
material requirements planning,MRP|資材所要量計画（MRP）|calculating which materials are needed, how many and when, and creating procurement proposals|MD01N / MD04
MRP type|MRPタイプ|a key that sets the planning method for a material|DISMM
MRP controller|MRP管理者|the person or group responsible for planning a material|DISPO
MRP area|MRPエリア|a unit for which requirements planning is carried out separately|BERID
MRP Live|MRP Live|the S/4HANA planning run that is executed largely in the HANA database|MD01N
consumption based planning,consumption-based planning|消費基準計画|planning based on past consumption rather than on dependent requirements|
reorder point|発注点|the stock level at which new procurement is triggered|MINBE
safety stock|安全在庫|extra stock kept to cover unexpected demand or late delivery|EISBE
lot size|ロットサイズ|the quantity to be produced or procured at one time|DISLS
planned order|計画手配|a proposal from planning that can be converted into a requisition or production order|PLAF
planned delivery time|納入予定日数|the number of days needed to obtain a material from outside|PLIFZ
dependent requirement|従属所要量|a requirement for a component that results from a higher-level product|
independent requirement|独立所要量|a requirement planned directly, not derived from another product|MD61
stock/requirements list|在庫/所要量一覧|the current overview of stock, receipts and requirements for a material|MD04
bill of material,BOM,bills of material|部品表|a structured list of the components that make up a product|CS01 / STKO・STPO
work center|作業区|a place or machine where an operation is carried out|CR01
production order|製造指図|an order stating what is to be produced, how much and when|CO01 / AUFK・AFKO
cost center|原価センタ|a unit within a controlling area where costs arise|KOSTL / CSKS
profit center|利益センタ|a unit used to judge profitability internally|PRCTR / CEPC
internal order|内部指図|an order used to collect and monitor costs of a job or measure|KO01 / AUFK
cost element|原価要素|a category of costs in controlling; in S/4HANA it is a type of G/L account|KSTAR
general ledger,G/L|総勘定元帳|the central record of all accounting postings of a company|FAGL
G/L account,general ledger account|G/L勘定|an account in the general ledger|SAKNR / HKONT / SKA1・SKB1
universal journal|ユニバーサルジャーナル|the single S/4HANA table that combines financial, controlling, asset and material ledger data|ACDOCA
reconciliation account|統制勘定|a G/L account updated automatically from a subledger such as accounts payable|AKONT
accounts payable,AP|買掛金管理|the part of accounting that deals with amounts owed to suppliers|FI-AP
accounts receivable,AR|売掛金管理|the part of accounting that deals with amounts owed by customers|FI-AR
clearing|消込|matching open items against each other so that their balance is zero|
open item|未消込明細|an item that has been posted but not yet cleared|
debit|借方|an entry on the left side of an account|SHKZG = S
credit|貸方|an entry on the right side of an account|SHKZG = H
terms of payment,payment terms|支払条件|the agreed rules on when an invoice is due and which discounts apply|ZTERM
incoterms|インコタームズ|international rules stating who bears costs and risk in a delivery|INCO1
tax code|税コード|a key that determines the tax rate and account for a posting|MWSKZ
output|出力|a document or message such as a printed order, email or EDI message sent from the system|NAST
output determination|出力決定|the automatic selection of the message, medium and time for output|NACE
configuration,customizing|カスタマイジング（設定）|adapting the standard system to a company's needs through settings, without programming|SPRO
implementation guide,IMG|導入ガイド（IMG）|the structured list of all configuration activities|SPRO
transaction code,tcode,T-code|トランザクションコード|a short code that starts a function in SAP GUI|SE93 / TSTC
transaction|トランザクション|a function started by a transaction code; also a business event recorded in the system|
master data|マスタデータ|data that stays the same for a long time and is used again and again|
transactional data,transaction data|トランザクションデータ|data created by day-to-day business events|
transport request|移送依頼|a package of changes to be moved from one system to another|SE09 / SE10 / STMS
transport|移送|to move development or configuration from one system to another|STMS
authorization object|権限オブジェクト|a group of fields checked together to decide whether a user may do something|SU21
variant|バリアント|a saved set of selection values for a program|
enhancement|拡張|adding custom logic to standard SAP without modifying it|SMOD・CMOD・SE18・SE19
modification|モディフィケーション（標準修正）|a change made directly to standard SAP objects|
user exit|ユーザ出口|a place in standard code where a customer can add their own logic|
business add in,business add-in,BAdI,BADI|BAdI（ビジネスアドイン）|an object-oriented enhancement point where custom logic can be implemented|SE18 / SE19
business application programming interface,BAPI|BAPI|a standard function module that lets programs carry out a business task|BAPI
function module|汎用モジュール|a reusable ABAP procedure stored in a function group|SE37
data element|データエレメント|a dictionary object describing the meaning and labels of a field|SE11
domain|ドメイン|a dictionary object defining the technical type and allowed values of a field|SE11
internal table|内部テーブル|a table held in memory while an ABAP program runs|
work area|作業領域|a structure that holds one line of an internal table|
core data services,CDS|CDS（コアデータサービス）|a way of defining semantic data models in the database layer|
CDS view|CDSビュー|a data model defined with Core Data Services that can be read like a table|
associations,association|アソシエーション|a relationship between CDS entities that is joined only when used|
compatibility view|互換ビュー|a view that lets old programs read former tables whose data is now stored elsewhere|
simplification item|簡素化項目|a documented change in S/4HANA that may affect existing processes or code|
simplification list|簡素化リスト|the catalogue of functional changes between ECC and S/4HANA|
SAP Fiori,Fiori|SAP Fiori|SAP's design and set of role-based apps for web and mobile|
Fiori launchpad|Fioriローンチパッド|the start page from which users open Fiori apps|
S/4HANA|SAP S/4HANA|SAP's ERP suite that runs only on the HANA in-memory database|
ERP central component,ECC|SAP ECC|the predecessor of S/4HANA|
greenfield|グリーンフィールド（新規導入）|an approach in which S/4HANA is implemented from scratch|
brownfield,system conversion|ブラウンフィールド（システムコンバージョン）|an approach in which an existing ECC system is converted to S/4HANA|
intercompany|会社間|between two companies in the same group|
cross company code,cross-company code|会社コード間|involving more than one company code|
hierarchy|階層|an arrangement of objects in levels|
view|ビュー|a part of a master record for one department, or a virtual table based on other tables|
indicator|フラグ（区分）|a field that switches a function on or shows a status|
header|ヘッダ|the part of a document with data valid for the whole document|
item|明細|a line of a document describing one material or service|
document|伝票|a record of a business transaction in the system|
requirement|所要量|a quantity of material needed at a certain time|
field|項目|a single unit of data on a screen or in a table|
workflow|ワークフロー|a sequence of steps passed automatically to the people responsible|SWIA
IDoc|IDoc|SAP's standard format for exchanging data between systems|WE02 / EDIDC
supplier evaluation,vendor evaluation|仕入先評価|scoring suppliers by criteria such as price, quality and delivery|ME61
central procurement|中央購買|S/4HANA functions that let one system manage purchasing for several connected systems|
`;
