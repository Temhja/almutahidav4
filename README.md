# الشركة المتحدة للتوابل: المنيو التفاعلي

الزبون يختار الأكلة، يكبس على أي جزء منها، يشوف عبوة البهارات مالته وأوزانها، والطلبية تروح للواتساب. وجوه كل الأصناف ويا البحث.

## وين أغيّر شنو
| الملف | شنو بيه |
|---|---|
| `js/config.js` | رقم الواتساب، رقم البكسل، التوصيل، الأوزان وخصم الجملة (`mult`)، والأكلات ونقاطها |
| `js/catalog.js` | الأصناف والأسعار. `price: null` يعني السعر يتأكد بالواتساب |
| `assets/p/` | صور المنتجات (اسم الملف = رقم المنتج) |
| `assets/pack/` و`assets/heap.webp` | العبوات المقصوصة اللي گدام الأكلة، وكومات البهارات |
| `assets/dish/` | صور الأكلات |

## روابط الإعلانات
كل أكلة إلها رابط يفتحها مباشرة: `#shawarma-meat` `#shawarma-chicken` `#crispy` `#burger-meat` `#burger-chicken` `#fries` `#grill` `#rizo` `#kabsa` `#mandi`

## أحداث البكسل
`PageView` · `ViewContent` · `Search` · `AddToCart` · `InitiateCheckout` · `Contact` · `WhatsAppOrder` (custom). تشتغل بعد ما ينحط `META_PIXEL_ID`.

## النشر
Hostinger يقرأ فرع `main` بمجلد `public_html`. ماكو خطوة build.
