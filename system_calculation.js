let systems = [];

class Fraction {
	// BigInt input
	constructor(n, d = 1n) {
		if (d === 0n) throw new RangeError("0 cannot be denominator");
		if (d < 0n) {n = -n; d = -d;}
		const g = abs_bigint(gcd(n, d));
		this.n = n / g;
		this.d = d / g;
	}

	// Base 10 la converts "5" to 1/2 and "125" to 1/8 and stuff
	static from_fractional_part(str, base) {
		const [a = "", r = ""] = str.split("r");
		const n = BigInt(a.length);
		const m = BigInt(r.length);
		const A = digits_to_bigint(a, base);
		const B = digits_to_bigint(r, base);

		let num, den;
		if (r.length === 0) {
			num = A;
			den = base ** n;
		} else {
			const rep = base ** m - 1n;
			num = A * rep + B;
			den = base ** n * rep;
		}

		return new Fraction(num, den);
	}

	add(f) {
		if (typeof f === "bigint") f = new Fraction(f);
		const n = this.n * f.d + f.n * this.d;
		const d = this.d * f.d;
		return new Fraction(n, d);
	}

	subtract(f) {
		if (typeof f === "bigint") f = new Fraction(f);
		return this.add(f.negate());
	}

	negate() {
		return new Fraction(-this.n, this.d);
	}

	multiply(f) {
		if (typeof f === "bigint") f = new Fraction(f);
		const n = this.n * f.n;
		const d = this.d * f.d;
		return new Fraction(n, d);
	}

	divide(f) {
		if (typeof f === "bigint") f = new Fraction(f);
		return this.multiply(f.inverse());
	}

	inverse() {
		return new Fraction(this.d, this.n);
	}

	int_power(int) {
		if (int < 0n) {
			return this.int_power(-int).inverse();
		}
		return new Fraction(this.n ** int, this.d ** int);
	}

	// BigInt input
	mod(m) {
		return new Fraction(this.n % (m * this.d), this.d);
	}

	// Truncates value (rounds towards zero)
	truncate() {
		return this.subtract(this.mod(1n)).n;
	}

	is_int() {
		return this.d === 1n;
	}

	sign() {
		if (is_zero()) return 0n;
		if (is_negative()) return -1n;
		return 1n;
	}

	is_positive() {
		return this.n > 0n;
	}

	is_negative() {
		return this.n < 0n;
	}

	is_zero() {
		return this.n === 0n;
	}

	greater_than(f) {
		return this.subtract(f).is_positive();
	}

	lesser_than(f) {
		return this.subtract(f).is_negative();
	}

	equal_to(f) {
		if (typeof f === "bigint") f = new Fraction(f);
		return this.n === f.n && this.d === f.d;
	}

	abs() {
		return this.is_negative() ? this.negate() : this;
	}

	terminates(base = 10n) {
		let d = this.d;
		let g = gcd(d, base);
		while (g > 1n) {
			while (d % g === 0n) d /= g;
			g = gcd(d, base);
		}
		return d === 1n;
	}

	expect_positive(message = "Input must be positive") {
		if (!this.is_positive()) throw new InputUnrepresentableError(message);
		return this;
	}

	expect_nonnegative(message = "Input must not be negative") {
		if (this.is_negative()) throw new InputUnrepresentableError(message);
		return this;
	}

	expect_int(message = "Input must be an integer") {
		if (!this.is_int()) throw new InputUnrepresentableError(message);
		return this;
	}

	expect_int_and_get(message) {
		return this.expect_int(message).n;
	}

	expect_terminates(base, message = "Input must terminate") {
		if (!this.terminates(base)) throw new InputUnrepresentableError(message);
	}

	// Returns decimal expansion as a string
	// new Fraction(123n, 10000n).expect_terminates_and_get(10n) === "0123"
	expect_terminates_and_get(base, message) {
		if (base < 2n || base > MAX_BASE) {
			throw new RangeError(`Base must be an int from 2 to ${MAX_BASE}`);
		}
		this.expect_terminates(base, message);
		let f = this.abs();
		let output = "";
		while (true) {
			f = f.mod(1n).multiply(base);
			if (f.is_zero()) break;
			output += to_base(f.truncate(), base);
		}
		return output;
	}

	// the floor of the log of the absolute value
	// Could this be optimised? right now it converts the entire thing to a string and gets the length...
	// does it even need to be optimised?
	exponent(base) {
		let f = this.abs();
		let negative = f.lesser_than(1n);
		if (negative) f = f.inverse();
		let abs = BigInt(to_base(f.truncate(), base).length) - 1n;
		if (negative) {
			// Weird extra thing idk how to explain it, for below 1 it needs ceil instead of floor which
			// differs by only these points that are exactly equal to a power of the base
			if (f.divide(base ** abs).equal_to(1n)) return -abs;
			return -abs - 1n;
		} else {
			return abs;
		}
	}

	significand(base) {
		let exponent = -this.exponent(base);
		let magnitude = base ** abs_bigint(this.exponent(base));
		if (exponent < 0n) {
			return this.divide(magnitude);
		} else {
			return this.multiply(magnitude);
		}
	}

	toString() {
		if (this.is_int()) return this.expect_int_and_get();
		let int_part = this.truncate();
		if (this.terminates(10n)) return `${this.truncate()}.${this.expect_terminates_and_get(10n)}`;
		if (int_part !== 0n) {
			let frac_part = this.mod(1n).abs();
			return `${int_part} ${frac_part.n}/${frac_part.d}`;
		} else {
			return `${this.n}/${this.d}`;
		}
	}
}

const small_roots = new Map([
	["4,2", 2n],
	["9,2", 3n],
	["16,2", 4n],
	["25,2", 5n],
	["36,2", 6n],
	["49,2", 7n],
	["64,2", 8n],
	["81,2", 9n],
	["100,2", 10n],
	["8,3", 2n],
	["27,3", 3n],
	["64,3", 4n],
	["16,4", 2n],
	["81,4", 3n],
	["32,5", 2n],
	["64,6", 2n]
]);

function bigint_pow_fraction(base, exponent) {
	if (exponent.is_negative()) {
		return bigint_pow_fraction(base, exponent.negate()).inverse();
	}
	if (exponent.is_int()) {
		return new Fraction(base ** exponent.n);
	}
	if (exponent.n > 1n) {
		return bigint_pow_fraction(base, new Fraction(1n, exponent.d)).int_power(exponent.n);
	}
	if (base < 2n || base > 100n) {
		throw new RangeError("Invalid base");
	}
	let result = small_roots.get(`${base},${exponent.d}`);
	if (typeof result === "undefined") {
		throw new InputParseError("Input is irrational")
	}
	return new Fraction(result);
}

class InputParseError extends Error {
	constructor(message = "Cannot parse input") {
		super(message);
		this.name = "InputParseError";
	}
}

class InputUnrepresentableError extends Error {
	constructor(message = "Cannot represent input") {
		super(message);
		this.name = "InputUnrepresentableError";
	}
}

// Should be used when the output is expected to be roughly more than 2000 characters.
// If the output is not expected to be significantly longer than the input implementations are not required to throw this error.
class OutputTooLargeError extends Error {
	constructor(message = "Output too large") {
		super(message);
		this.name = "OutputTooLargeError";
	}
}

class MultiplePossibleOutputsError extends Error {
	constructor(message = "This input can refer to multiple numbers") {
		super(message);
		this.name = "MultiplePossibleOutputsError";
	}
}

const RADIX = ".";
const GROUP_SEPERATOR = ",";
const REPETEND_MARKER = "r";
const DIVISION = "/";
const EXPONENT_MARKER = "e";
const PERCENT = "%";

// LEGAL INPUTS:
// X is an InputNumber.
// Z is an InputNumber OR InputScientificNotation.
// XeX - InputScientificNotation (The second X can only be an integer)
// X - InputNumber
// Z/Z - InputFraction
// Z Z/Z - InputMixedFraction
// A is any class above
// A% - InputPercentage

// A single decimal number, multiple are found in expressions like "8/9" or "1.35e7"
// Constructor should only have valid single numbers passed into it, like "1.25", "0", "-1.0r3", "1,000,000", etc. "1/2" and "6e4" won't work.
class InputNumber {
	constructor(string, base) {
		this.input = string;
		this.base = base;

		let int_and_frac_part = string.split(RADIX);
		if (int_and_frac_part.length > 2) throw new InputParseError("Only one radix point allowed");
		this.input_int_part = int_and_frac_part[0];
		this.input_frac_part = int_and_frac_part[1]; // Can be undefined

		this.negative = false;
		if (this.input_int_part[0] === "-") {
			this.negative = true;
			this.input_int_part = this.input_int_part.slice(1);
		}

		this.input_int_part_groups = this.input_int_part.split(GROUP_SEPERATOR);
		if (this.input_int_part_groups.includes("") && this.input_int_part_groups.length > 1) throw new InputParseError("Invalid grouping");

		this.int_part_digits = this.input_int_part.replaceAll(GROUP_SEPERATOR, "");

		if (this.input_frac_part) {
			let repeating_and_nonrepeating_part = this.input_frac_part.split(REPETEND_MARKER);
			if (repeating_and_nonrepeating_part.length > 2) throw new InputParseError("Only one repetend marker allowed");
			this.input_frac_part_non_repetend = repeating_and_nonrepeating_part[0];
			this.input_frac_part_repetend = repeating_and_nonrepeating_part[1]; // Can be undefined
		}
	}

	get value() {
		if (typeof this._value !== 'undefined') return this._value;
		// These two not included as an object parameter as they differ in the case of values with "r9".
		// Example: "0.r9" should have an integer part of 1n. input_int_part should be 0 because it should exactly reflect what is entered.
		let int_part = digits_to_bigint(this.int_part_digits, this.base);
		let frac_part = Fraction.from_fractional_part(this.input_frac_part ?? "0", this.base);

		if (this.negative) {
			frac_part.n = -frac_part.n;
			int_part = -int_part;
		}

		this._value = frac_part.add(int_part);
		return this._value;
	}
}

class InputScientificNotation {
	//
	constructor(string, base) {
		this.input = string;
		this.base = base;
		let significand_and_exponent = string.split(EXPONENT_MARKER);
		if (significand_and_exponent.length < 2) throw new InputParseError("Input isn't scientific notation");
		if (significand_and_exponent.length > 2) throw new InputParseError("Only one scientific notation marker allowed");
		if (significand_and_exponent.includes("")) throw new InputParseError("Scientific notation must include both a significand and exponent");
		this.significand = new InputNumber(significand_and_exponent[0], base);
		this.exponent = new InputNumber(significand_and_exponent[1], base);
	}

	get value() {
		if (typeof this._value !== 'undefined') return this._value;

		let exponent = this.exponent.value;
		let magnitude = bigint_pow_fraction(this.base, exponent);
		this._value = this.significand.value.multiply(magnitude);
		return this._value;
	}
}

function to_InputNumber_or_InputScientificNotation(string, base) {
	if (string.split(EXPONENT_MARKER).length > 1) {
		return new InputScientificNotation(string, base);
	} else {
		return new InputNumber(string, base);
	}
}

// numerator and denominator can be InputNumber or InputScientificNotation.
class InputFraction {
	constructor(string, base) {
		this.input_string = string;
		this.base = base;
		let numerator_and_denominator = string.split(DIVISION);
		if (numerator_and_denominator.length < 2) throw new InputParseError("Input isn't a fraction");
		if (numerator_and_denominator.length > 2) throw new InputParseError("Only one fraction allowed");
		if (numerator_and_denominator.includes("")) throw new InputParseError("Fractions must include both a numerator and denominator");
		this.numerator = to_InputNumber_or_InputScientificNotation(numerator_and_denominator[0], base);
		this.denominator = to_InputNumber_or_InputScientificNotation(numerator_and_denominator[1], base);
	}

	get value() {
		if (typeof this._value !== 'undefined') return this._value;

		if (is_scientific_notation(this.numerator) && is_scientific_notation(this.denominator)) {
			let exponent = this.numerator.exponent.value.subtract(this.denominator.exponent.value);
			let magnitude = bigint_pow_fraction(this.base, exponent);
			this._value = this.numerator.significand.value
				.divide(this.denominator.significand.value)
				.multiply(magnitude);
		} else {
			this._value = this.numerator.value.divide(this.denominator.value);
		}
		return this._value;
	}
}

class InputMixedFraction {
	constructor(string, base) {
		this.input_string = string;
		this.base = base;
		let whole_and_fraction_parts = string.split(" ");
		if (whole_and_fraction_parts.length < 2) throw new InputParseError("Input isn't a mixed fraction");
		if (whole_and_fraction_parts.length > 2) throw new InputParseError("Only one fraction allowed");
		if (whole_and_fraction_parts.includes("")) throw new InputParseError("Fractions must include both a numerator and denominator");
		this.whole_part = to_InputNumber_or_InputScientificNotation(whole_and_fraction_parts[0], base);
		this.fraction = new InputFraction(whole_and_fraction_parts[1], base);
		if (this.fraction.numerator.value.is_negative() || this.fraction.denominator.value.is_negative()) {
			throw new InputParseError("Both numerator and denominator must be positive in a mixed fraction");
		}
	}

	get value() {
		if (typeof this._value !== 'undefined') return this._value;

		if (this.whole_part.value.is_positive()) {
			this._value = this.whole_part.value.add(this.fraction.value);
		} else {
			this._value = this.whole_part.value.subtract(this.fraction.value);
		}
		return this._value;
	}
}

class InputPercentage {
	constructor(string, base) {
		this.input_string = string;
		this.base = base;
		if (string[string.length-1] !== PERCENT) throw new InputParseError("Input isn't a percentage");
		this.percentage = to_non_percentage(string.substring(0, string.length-1), base);
	}

	get value() {
		if (typeof this._value !== 'undefined') return this._value;
		this._value = this.percentage.value.divide(this.base ** 2n);
		return this._value;
	}
}

function is_number(input) {
	return input.constructor.name === "InputNumber";
}

function is_scientific_notation(input) {
	return input.constructor.name === "InputScientificNotation";
}

function is_fraction(input) {
	return input.constructor.name === "InputFraction";
}

function is_mixed_fraction(input) {
	return input.constructor.name === "InputMixedFraction";
}

function is_percentage(input) {
	return input.constructor.name === "InputPercentage";
}

function is_not_fraction_types(input) {
	return is_number(input) || is_scientific_notation(input) || is_percentage(input);
}

function to_non_percentage(string, base) {
	if (string.split(" ").length > 1) {
		return new InputMixedFraction(string, base);
	} else if (string.split(DIVISION).length > 1) {
		return new InputFraction(string, base);
	} else {
		return to_InputNumber_or_InputScientificNotation(string, base);
	}
}

function to_input(string, base = 10n) {
	string = string.trim();
	if (string === "") {
		throw new InputParseError("Input cannot be empty");
	}
	if (string[string.length-1] === PERCENT) {
		return new InputPercentage(string, base);
	} else {
		return to_non_percentage(string, base);
	}
}

function abs_bigint(n) {
	return n >= 0 ? n : -n;
}

// No checks in place for if the int is indeed nonnegative
function str_nonnegative_int_digit_by_digit(digits) {
	const base = BigInt(digits.length);
	return function(string) {
		return Array.from(string, (c) => digits[c]).join(" ");
	}
}

function str_int_digit_by_digit(digits, negative_marker) {
	const base = BigInt(digits.length);
	const positive_ints = str_nonnegative_int_digit_by_digit(digits);
	return function(string) {
		let positive = true;
		if (string[0] === "-") {
			positive = false;
			string = string.slice(1);
		}
		let output = positive_ints(string);
		if (positive) return output;
		return [negative_marker, output].join(" ");
	}
}

function str_rational_digit_by_digit(digits, negative_marker, radix_marker) {
	const base = BigInt(digits.length);
	const nonnegative_ints = nonnegative_int_digit_by_digit(digits, negative_marker);
	return function(string) {
		let output;
		if (fraction.is_int()) {
			output = nonnegative_ints(fraction.n);
		} else {
			output = [
				nonnegative_ints(fraction.truncate()),
				radix_marker,
				nonnegative_ints(fraction.expect_terminates_and_get(base))
			].join(" ");
		}
		if (!fraction.is_negative()) return output;
		return [negative_marker, output].join(" ");
	}
}

// No checks in place for if the int is indeed nonnegative
function nonnegative_int_digit_by_digit(digits) {
	const base = BigInt(digits.length);
	return function(int) {
		return Array.from(to_base(int, base), (c) => digits[c]).join(" ");
	}
}

function int_digit_by_digit(digits, negative_marker) {
	const base = BigInt(digits.length);
	const positive_ints = nonnegative_int_digit_by_digit(digits);
	return function(int) {
		let output = positive_ints(int);
		if (int >= 0n) return output;
		return [negative_marker, output].join(" ");
	}
}

function rational_digit_by_digit(digits, negative_marker, radix_marker) {
	const base = BigInt(digits.length);
	const nonnegative_ints = nonnegative_int_digit_by_digit(digits);
	const str_nonnegative_ints = str_nonnegative_int_digit_by_digit(digits);
	return function(fraction) {
		let output;
		if (fraction.is_int()) {
			output = nonnegative_ints(fraction.n);
		} else {
			output = [
				nonnegative_ints(fraction.truncate()),
				radix_marker,
				str_nonnegative_ints(fraction.expect_terminates_and_get(base))
			].join(" ");
		}
		if (!fraction.is_negative()) return output;
		return [negative_marker, output].join(" ");
	}
}

/*
possible return values:
{
	type: "number",
	value
}
{
	type: "scientific notation",
	significand,
	exponent
}
{
	type: "fraction",
	numerator,
	denominator
}
{
	type: "mixed fraction",
	numerator,
	denominator,
	integer
}
{
	type: "percentage",
	value
}
should prob switch over to TypeScript atp, this is pain

This function shouldn't throw expect errors
*/
function output_method_heuristic(input, output_base, desired_types /* list of supported types as string, excluding number */) {
	if (desired_types.length === 0) throw new Error("Unspecified desired types");
	if (is_not_fraction_types(input) && desired_types.includes("scientific notation")) {
		let [true_significand, true_exponent] = normalize_scientific_notation(input, output_base);
		if (true_exponent <= -4n) {
			return { type: "scientific notation", significand: true_significand, exponent: true_exponent };
		}
		if (true_significand.terminates() && true_exponent > 4n) {
			if (true_significand.expect_terminates_and_get(output_base).length < true_exponent/2n) {
				return { type: "scientific notation", significand: true_significand, exponent: true_exponent };
			}
		}
	}
	return { type: "number", value: input.value };
}

function normalize_scientific_notation(input, base) {
	if (is_scientific_notation(input)) {
		return [
			input.significand.value.significand(base),
			input.exponent.value.add(input.significand.value.exponent(base))
		];
	} else if (is_not_fraction_types(input)) {
		return [
			input.value.significand(base),
			new Fraction(input.value.exponent(base))
		];
	} else throw new Error("Bad input to normalize_scientific_notation");
}

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MAX_BASE = BigInt(DIGITS.length);

function digits_to_bigint(s, base = 10n) {
	if (base < 2n || base > MAX_BASE) {
		throw new RangeError(`Base must be an int from 2 to ${MAX_BASE}`);
	}

	let result = 0n;

	for (const ch of s) {
		const digit = DIGITS.indexOf(ch);
		if (digit === -1) {
			throw new InputParseError(`Invalid digit "${ch}"`);
		}
		if (digit >= base) {
			throw new InputParseError(`Invalid digit "${ch}" for base ${base}`);
		}
		result = result * base + BigInt(digit);
	}

	return result;
}

function from_base(intstr, base) {
	let s = intstr;
	let negative = false;

	if (s[0] === "-") {
		negative = true;
		s = s.slice(1);
	}
	if (s === "") {
		throw new SyntaxError("Cannot convert empty string to BigInt");
	}

	const result = digits_to_bigint(s, base);
	return negative ? -result : result;
}

function to_base(bigint, base) {
	if (base < 2n || base > MAX_BASE) {
		throw new RangeError(`Base must be an int from 2 to ${MAX_BASE}`);
	}
	return bigint.toString(Number(base)).toUpperCase();
}

function gcd(x, y) {
	while (y) [x, y] = [y, x % y];
	return x;
}

function split_words(string) {
	return string.split(/\s+/).filter((word) => word !== "");
}

function magnitude_bigint(n, base) {
	return (n < 0n ? -n : n).toString(base).length
}



addEventListener("DOMContentLoaded", (event) => {
	let base = 10n;

	let to_input_element = document.querySelector("#to_input");
	let to_output_element = document.querySelector("#to_output");
	let from_input_element = document.querySelector('#from_input');
	let from_output_element = document.querySelector('#from_output');

	function to_system() {
		try {
			let output = Object.values(systems)[0].to(to_input(to_input_element.value, base));
			if (output.length > 10_000) throw new OutputTooLargeError();
			to_output_element.innerHTML = output;
		} catch(e) {
			to_output_element.innerHTML = e.message + "!";
		}
	}

	function from_system() {
		try {
			from_output_element.innerHTML = Object.values(systems)[0].from(from_input_element.value, 10n);
		} catch(e) {
			from_output_element.innerHTML = e.message + "!";
		}
	}

	to_input_element.addEventListener("input", (_) => {to_system()});
	from_input_element.addEventListener("input", (_) => {from_system()});

	let base_slider = document.querySelector("#base_slider")
	let base_view = document.querySelector("#base_indicator")

	base_slider.addEventListener("input", (_) => {
		base_view.innerHTML = base_slider.value;
		base = BigInt(base_slider.value);
		to_system();
		from_system();
	})

	to_system();
	from_system();
})
