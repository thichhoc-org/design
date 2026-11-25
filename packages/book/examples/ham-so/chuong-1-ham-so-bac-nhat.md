---
short: Hàm số bậc nhất
---
# Hàm số bậc nhất {#ham-so-bac-nhat}

::: objectives
- Hiểu khái niệm hàm số, tập xác định và tập giá trị.
- Nhận biết hàm số bậc nhất $y = ax + b$ và ý nghĩa của hệ số $a$, $b$.
- Vẽ được đồ thị và xét được tính đồng biến, nghịch biến của hàm số bậc nhất.
:::

Từ quãng đường một chiếc xe đi được theo thời gian đến số tiền điện phải trả theo số ki-lô-oát giờ, rất nhiều đại lượng trong đời sống phụ thuộc vào một đại lượng khác. Toán học gọi mối phụ thuộc ấy là {{hàm số}}[^lich-su].

[^lich-su]: Từ "function" được Leibniz dùng từ năm 1673; ký hiệu $f(x)$ do Euler đưa vào năm 1734.

## Khái niệm hàm số {#khai-niem}

::: definition #dn-ham-so Hàm số
Cho tập hợp khác rỗng $D \subset \mathbb{R}$. Nếu với mỗi giá trị của $x$ thuộc $D$ có một và chỉ một giá trị tương ứng của $y$ thuộc $\mathbb{R}$ thì ta có một **hàm số**. Ta gọi $x$ là {{biến số}}, $y$ là hàm số của $x$, và $D$ là {{tập xác định}} của hàm số.
:::

::: margin
Một giá trị của $x$ chỉ được cho **đúng một** giá trị của $y$. Hai giá trị khác nhau của $x$ thì vẫn có thể cho cùng một $y$.
:::

Một hàm số có thể được cho bằng một công thức, bằng một bảng hay bằng một đồ thị. Khi hàm số cho bằng công thức $y = f(x)$ mà không nói rõ tập xác định, ta hiểu {{tập xác định => tập xác định, quy ước}} là tập hợp các số thực $x$ làm cho biểu thức $f(x)$ có nghĩa.

::: example Tìm tập xác định
Tìm tập xác định của hàm số $y = \dfrac{1}{x - 2}$.

::: solution
Biểu thức $\dfrac{1}{x - 2}$ có nghĩa khi $x - 2 \neq 0$, tức là $x \neq 2$. Vậy tập xác định là $D = \mathbb{R} \setminus \{2\}$.
:::
:::

Tập hợp các giá trị $y = f(x)$ khi $x$ chạy khắp $D$ gọi là {{tập giá trị}} của hàm số.

## Hàm số bậc nhất và đồ thị {#bac-nhat}

::: definition #dn-bac-nhat Hàm số bậc nhất
{{Hàm số bậc nhất}} là hàm số cho bởi công thức $y = ax + b$, trong đó $a$, $b$ là các số thực cho trước và $a \neq 0$.
:::

Hàm số bậc nhất xác định với mọi $x \in \mathbb{R}$. {{Đồ thị}} của nó là một {{đường thẳng}}: hệ số $a$ gọi là {{hệ số góc}}, còn $b$ là tung độ của giao điểm với trục $Oy$.

::: table #bang-gia-tri Một số giá trị của hàm số $y = 2x - 1$
| $x$ | $-1$ | $0$ | $1$ | $2$ | $3$ |
|:---:|:---:|:---:|:---:|:---:|:---:|
| $y$ | $-3$ | $-1$ | $1$ | $3$ | $5$ |
:::

Chỉ cần hai điểm để vẽ một đường thẳng. Từ [@bang-gia-tri] ta lấy hai điểm $A(0; -1)$ và $B(1; 1)$ rồi nối chúng lại ([@hinh-duong-thang]).

::: figure #hinh-duong-thang Đồ thị hàm số $y = 2x - 1$ đi qua $A(0; -1)$ và $B(1; 1)$
![Đường thẳng y = 2x − 1 trên mặt phẳng toạ độ](hinh/duong-thang.svg)
:::

::: theorem #dl-dong-bien Tính đơn điệu
Hàm số bậc nhất $y = ax + b$ **đồng biến** trên $\mathbb{R}$ khi $a > 0$ và **nghịch biến** trên $\mathbb{R}$ khi $a < 0$.
:::

::: note
Hàm số hằng $y = b$ (khi $a = 0$) **không** phải hàm số bậc nhất. Đồ thị của nó là đường thẳng song song hoặc trùng với trục $Ox$, và nó không đồng biến cũng không nghịch biến.
:::

## Vị trí của hai đường thẳng {#hai-duong-thang}

Cho hai đường thẳng $d: y = ax + b$ và $d': y = a'x + b'$. Hai đường thẳng {{song song}} khi $a = a'$ và $b \neq b'$; chúng cắt nhau khi $a \neq a'$.

::: tip
Muốn biết hai đường thẳng có song song không, chỉ cần so sánh **hệ số góc** trước. Hệ số góc khác nhau thì chắc chắn cắt nhau, không cần vẽ.
:::

::: example #vd-giao-diem Tìm giao điểm
Tìm toạ độ giao điểm của hai đường thẳng $y = 2x - 1$ và $y = -x + 5$.

::: solution
Hoành độ giao điểm là nghiệm của phương trình $2x - 1 = -x + 5$, tức là $3x = 6$, $x = 2$. Khi đó $y = 2 \cdot 2 - 1 = 3$. Vậy giao điểm là $M(2; 3)$.
:::
:::

Để lập bảng giá trị cho nhiều hàm số cùng lúc, có thể dùng một đoạn chương trình ngắn.

::: listing #ma-bang-gia-tri Lập bảng giá trị của $y = ax + b$ bằng Python
```python
def bang_gia_tri(a, b, xs):
    """Trả về các cặp (x, y) với y = a*x + b."""
    return [(x, a * x + b) for x in xs]

print(bang_gia_tri(2, -1, range(-1, 4)))
# [(-1, -3), (0, -1), (1, 1), (2, 3), (3, 5)]
```
:::

::: exercises
1. Tìm tập xác định của hàm số $y = \sqrt{x - 3}$.
2. Trong các hàm số $y = 3 - 2x$, $y = \dfrac{x}{2}$, $y = x^2 + 1$, hàm số nào là hàm số bậc nhất? Xác định hệ số $a$, $b$ của chúng.
3. Vẽ đồ thị hàm số $y = -x + 2$. Hàm số này đồng biến hay nghịch biến? Vì sao?
4. Tìm $m$ để đường thẳng $y = (m - 1)x + 3$ song song với đường thẳng $y = 2x - 5$.
:::

::: answers
1. $D = [3; +\infty)$.
2. $y = 3 - 2x$ ($a = -2$, $b = 3$) và $y = \dfrac{x}{2}$ ($a = \dfrac{1}{2}$, $b = 0$). Hàm số $y = x^2 + 1$ không phải hàm số bậc nhất.
3. Đồ thị đi qua $(0; 2)$ và $(2; 0)$. Hàm số nghịch biến vì $a = -1 < 0$ (theo [@dl-dong-bien]).
4. Cần $m - 1 = 2$ và $3 \neq -5$, nên $m = 3$.
:::

::: summary
- Hàm số bậc nhất $y = ax + b$ ($a \neq 0$) có đồ thị là một đường thẳng.
- $a > 0$: đồng biến; $a < 0$: nghịch biến.
- Hai đường thẳng song song khi cùng hệ số góc và khác tung độ gốc.
:::
