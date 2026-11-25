---
short: Hàm số bậc hai
---
# Hàm số bậc hai {#ham-so-bac-hai}

::: objectives
- Nhận biết hàm số bậc hai và các hệ số của nó.
- Xác định đỉnh, trục đối xứng và chiều bề lõm của parabol.
- Lập bảng biến thiên và vẽ đồ thị hàm số bậc hai.
:::

Khi ném một quả bóng lên, độ cao của nó theo thời gian không tăng đều như một hàm số bậc nhất: bóng lên chậm dần, dừng lại, rồi rơi xuống. Đường đi ấy là một {{parabol}}.

## Định nghĩa {#dinh-nghia-bac-hai}

::: definition #dn-bac-hai Hàm số bậc hai
{{Hàm số bậc hai}} là hàm số cho bởi công thức
$$
y = ax^2 + bx + c,
$$
trong đó $a$, $b$, $c$ là các số thực cho trước và $a \neq 0$. Tập xác định của hàm số là $\mathbb{R}$.
:::

Khi $b = c = 0$ ta được hàm số $y = ax^2$, dạng đơn giản nhất đã học ở lớp 9[^lop-9].

[^lop-9]: Ở lớp 9, đồ thị $y = ax^2$ được vẽ bằng bảng giá trị đối xứng quanh $x = 0$.

## Đồ thị là một parabol {#do-thi-parabol}

::: theorem #dl-dinh Đỉnh và trục đối xứng
Đồ thị của hàm số $y = ax^2 + bx + c$ là một parabol có {{đỉnh}}
$$
I\left(-\frac{b}{2a};\; -\frac{\Delta}{4a}\right), \qquad \Delta = b^2 - 4ac,
$$
nhận đường thẳng $x = -\dfrac{b}{2a}$ làm {{trục đối xứng}}. Parabol quay bề lõm lên trên khi $a > 0$ và xuống dưới khi $a < 0$.
:::

::: margin
Đừng quên dấu trừ: hoành độ đỉnh là $-\dfrac{b}{2a}$, không phải $\dfrac{b}{2a}$.
:::

Thay vì nhớ công thức tung độ đỉnh, ta thường tính hoành độ đỉnh $x_0 = -\dfrac{b}{2a}$ rồi thay vào hàm số để được $y_0 = f(x_0)$.

::: figure #hinh-parabol Parabol $y = x^2 - 2x - 3$: đỉnh $I(1; -4)$, cắt trục hoành tại $(-1; 0)$ và $(3; 0)$
![Parabol y = x² − 2x − 3 với đỉnh I(1; −4)](hinh/parabol.svg)
:::

## Bảng biến thiên {#bang-bien-thien}

Từ [@dl-dinh], khi $a > 0$ hàm số nghịch biến trên $\left(-\infty; -\dfrac{b}{2a}\right)$ và đồng biến trên $\left(-\dfrac{b}{2a}; +\infty\right)$. So sánh với hàm số bậc nhất, xem [@dl-dong-bien, trang]: ở đây chiều biến thiên đổi đúng một lần, tại đỉnh.

::: table #bang-bien-thien-1 Bảng biến thiên của $y = x^2 - 2x - 3$
| $x$ | $-\infty$ | | $1$ | | $+\infty$ |
|:---:|:---:|:---:|:---:|:---:|:---:|
| $y$ | $+\infty$ | giảm | $-4$ | tăng | $+\infty$ |
:::

::: example #vd-ve-parabol Vẽ parabol
Vẽ đồ thị hàm số $y = x^2 - 2x - 3$.

::: solution
Ta có $a = 1 > 0$, $b = -2$, $c = -3$. Hoành độ đỉnh $x_0 = -\dfrac{-2}{2} = 1$, tung độ đỉnh $y_0 = 1 - 2 - 3 = -4$. Trục đối xứng là $x = 1$. Parabol cắt $Oy$ tại $(0; -3)$ và cắt $Ox$ tại các nghiệm của $x^2 - 2x - 3 = 0$, tức là $x = -1$ và $x = 3$. Nối các điểm đó ta được [@hinh-parabol].
:::
:::

::: note
Bảng biến thiên chỉ cần **đỉnh** và **dấu của $a$**. Các điểm khác chỉ giúp vẽ đồ thị chính xác hơn.
:::

::: tip
Nếu đã biết hai giao điểm với trục hoành $x_1$, $x_2$ thì hoành độ đỉnh là trung bình cộng $\dfrac{x_1 + x_2}{2}$ — nhanh hơn dùng công thức.
:::

::: exercises
1. Xác định đỉnh và trục đối xứng của parabol $y = 2x^2 + 4x - 1$.
2. Lập bảng biến thiên của hàm số $y = -x^2 + 4x$.
3. Tìm parabol $y = ax^2 + bx + 2$ biết nó đi qua $A(1; 5)$ và có trục đối xứng $x = -1$.
:::

::: answers
1. $x_0 = -1$, $y_0 = 2 - 4 - 1 = -3$: đỉnh $I(-1; -3)$, trục đối xứng $x = -1$.
2. $a = -1 < 0$, đỉnh $(2; 4)$: hàm số đồng biến trên $(-\infty; 2)$, nghịch biến trên $(2; +\infty)$, giá trị lớn nhất bằng $4$.
3. Từ $a + b + 2 = 5$ và $-\dfrac{b}{2a} = -1$ suy ra $b = 2a$, $3a = 3$: $y = x^2 + 2x + 2$.
:::

::: summary
- Hàm số bậc hai $y = ax^2 + bx + c$ ($a \neq 0$) có đồ thị là một parabol.
- Đỉnh $I\left(-\dfrac{b}{2a}; -\dfrac{\Delta}{4a}\right)$, trục đối xứng $x = -\dfrac{b}{2a}$.
- $a > 0$: bề lõm hướng lên, hàm số đạt giá trị nhỏ nhất tại đỉnh; $a < 0$: ngược lại.
:::
